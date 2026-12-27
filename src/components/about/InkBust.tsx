"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createProgram } from "@/lib/gl";
import { prefersReducedMotion } from "@/lib/ink";
import { paced, reportFrame, whenQuiet } from "@/lib/pace";
import { BUST_FRAG, BUST_VERT } from "@/three/shaders/bust";

/** Working grid for the volume. Fine enough for smooth light, small enough to solve in a few milliseconds. */
const COLS = 144;
const ROWS = 180;

const smooth = (t: number, from: number, to: number) => {
  const x = Math.min(Math.max((t - from) / (to - from), 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * Inflates the silhouette like a balloon: solve a membrane under pressure that is
 * pinned at the outline, then take its square root for a round cross-section.
 * Returns depth and surface slope per cell.
 */
function inflate(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, COLS, ROWS);
  const alpha = ctx.getImageData(0, 0, COLS, ROWS).data;
  // One spare cell all round stands for the empty page, so the solver needs no edge checks.
  const wide = COLS + 2;
  const u = new Float32Array(wide * (ROWS + 2));
  const inside: number[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) if (alpha[(y * COLS + x) * 4 + 3] >= 110) inside.push((y + 1) * wide + x + 1);
  }
  const cells = Int32Array.from(inside);
  const floor = ROWS * wide;
  for (let pass = 0; pass < 150; pass++) {
    // The body carries on below the picture, so the lower edge is left open.
    u.copyWithin(floor + wide, floor, floor + wide);
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k];
      u[i] += ((u[i - 1] + u[i + 1] + u[i - wide] + u[i + wide] + 1) / 4 - u[i]) * 1.9;
    }
  }
  u.copyWithin(floor + wide, floor, floor + wide);
  const at = (x: number, y: number) => u[(y + 1) * wide + x + 1];
  const peak = u.reduce((a, b) => Math.max(a, b), 1e-6);
  const shape = new Float32Array(COLS * ROWS * 4);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const depth = Math.sqrt(Math.max(at(x, y), 0) / peak);
      const slope = 11 / peak;
      shape.set([depth * 0.24, (at(x - 1, y) - at(x + 1, y)) * slope, (at(x, y + 1) - at(x, y - 1)) * slope, 1], i * 4);
    }
  }
  // Soften the slopes, so the light glides over the grid instead of catching on each step of the outline.
  for (let pass = 0; pass < 3; pass++) {
    const from = shape.slice();
    for (let y = 1; y < ROWS - 1; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        const i = (y * COLS + x) * 4;
        for (const c of [1, 2]) {
          const cross = from[i + c - 4] + from[i + c + 4] + from[i + c - COLS * 4] + from[i + c + COLS * 4];
          shape[i + c] = from[i + c] * 0.3 + cross * 0.175;
        }
      }
    }
  }
  return shape;
}

function buildGrid(cols: number, rows: number) {
  const points = new Float32Array((cols + 1) * (rows + 1) * 2);
  const index = new Uint16Array(cols * rows * 6);
  let p = 0;
  let k = 0;
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) points.set([x / cols, y / rows], 2 * p++);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = y * (cols + 1) + x;
      index.set([a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1], k);
      k += 6;
    }
  }
  return { points, index };
}

function createBust(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true });
  if (!gl) throw new Error("WebGL2 is not available");
  const program = createProgram(gl, BUST_FRAG, BUST_VERT);
  const { points, index } = buildGrid(90, 112);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  const texture = (unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  texture(0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  texture(1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, COLS, ROWS, 0, gl.RGBA, gl.FLOAT, inflate(image));

  gl.useProgram(program.handle);
  gl.uniform1i(program.u.uImage, 0);
  gl.uniform1i(program.u.uShape, 1);
  gl.uniform1f(program.u.uAspect, image.naturalHeight / image.naturalWidth);
  // The near side is drawn first, so the far side is only worked out where it shows.
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    render(t: number, turnX: number, turnY: number) {
      const dpr = Math.min(window.devicePixelRatio || 1, paced([1.5, 1.25, 1, 0.75]));
      const [w, h] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(program.u.uTime, t);
      gl.uniform1f(program.u.uFlow, smooth(t, -0.25, 1.3));
      // Overshoots a little as it fills, like something soft finding its shape.
      const fill = smooth(t, 0.55, 1.9) * (1 + 0.22 * Math.sin((t - 1.4) * 5) * Math.exp(-Math.max(t - 1.4, 0) * 1.9));
      gl.uniform1f(program.u.uFill, fill);
      gl.uniform2f(program.u.uTurn, turnX * Math.min(fill, 1), turnY * Math.min(fill, 1));
      for (const side of [1, -1]) {
        gl.uniform1f(program.u.uSide, side);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** The silhouette of the About section: flows onto the page, fills out into a body, then keeps gently moving. */
export function InkBust() {
  const figure = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"wait" | "live" | "still">("wait");

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = figure.current!.querySelector("img")!;
    if (!canvas) return;
    if (prefersReducedMotion()) {
      setState("still");
      return;
    }
    let raf = 0;
    let bust: ReturnType<typeof createBust> | null = null;
    let starting = false;
    let live = true;
    let visible = false;
    let time = 0;
    let last = 0;
    const aim = { x: 0, y: 0 };
    const turn = { x: 0, y: 0 };

    const frame = (now: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      reportFrame(now);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      time += dt;
      // A slow sway, a quicker small one on top, and a glance towards the pointer.
      const swayX = Math.sin(time * 0.55) * 0.3 + Math.sin(time * 1.35 + 1) * 0.07 + aim.x * 0.28;
      const swayY = Math.sin(time * 0.42 + 2) * 0.06 + Math.sin(time * 1.1) * 0.025 + aim.y * 0.12;
      const follow = Math.min(dt * 3.5, 1);
      turn.x += (swayX - turn.x) * follow;
      turn.y += (swayY - turn.y) * follow;
      bust!.render(time, turn.x, turn.y);
    };
    const run = () => {
      if (!bust || !visible || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const start = async () => {
      if (starting) return;
      starting = true;
      try {
        await image.decode();
        if (!live) return;
        bust = createBust(canvas, image);
        // Draw once out of sight, so the graphics card has everything ready.
        bust.render(0, 0, 0);
        setState("live");
        run();
      } catch {
        if (live) setState("still");
      }
    };

    // Starts as its top edge comes into view, and rests whenever it is off screen.
    const observer = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) start().then(run);
      },
      { rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(figure.current!);
    // Shaping the body takes a moment, so it happens before anyone scrolls here.
    const skipEarly = whenQuiet(start, 6000);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !visible) return;
      const box = canvas.getBoundingClientRect();
      aim.x = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / window.innerWidth));
      aim.y = Math.max(-1, Math.min(1, (e.clientY - box.top - box.height / 2) / window.innerHeight));
    };
    const onLost = () => live && setState("still");
    window.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      live = false;
      observer.disconnect();
      skipEarly();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      bust?.dispose();
    };
  }, []);

  return (
    <figure ref={figure} className="about-portrait" data-bust={state}>
      <Image
        src="/images/ink-portrait.webp"
        width={900}
        height={1125}
        loading="eager"
        alt="Abstract ink silhouette of a head in profile, dissolving into water."
      />
      {state !== "still" && <canvas ref={canvasRef} aria-hidden="true" />}
    </figure>
  );
}

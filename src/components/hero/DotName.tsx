"use client";

import { useEffect, useRef } from "react";
import { createProgram } from "@/lib/gl";
import { prefersReducedMotion } from "@/lib/ink";
import { onPace, paced, reportFrame } from "@/lib/pace";
import { DOTS_BLANK, DOTS_FRAG, DOTS_STEP, DOTS_VERT } from "@/three/shaders/dots";

/** Seconds from the first dot appearing to the finished name. */
const JOIN = 2.3;
/** Detail of the bitmap the letters are sampled from, per CSS pixel. */
const DETAIL = 2;
const FLOATS = 4;

/** Fills the letters with dots. Returns x, y pairs in the stage's own pixels, and the gap between dots. */
function sample(words: HTMLElement[], stage: DOMRect, dpr: number, most: number) {
  // Only the part of the stage that holds the words, plus a little for overhanging serifs.
  const boxes = words.map((word) => word.getBoundingClientRect());
  const pad = boxes[0].height * 0.15;
  const x0 = Math.max(Math.min(...boxes.map((b) => b.left)) - stage.left - pad, 0);
  const y0 = Math.max(Math.min(...boxes.map((b) => b.top)) - stage.top - pad, 0);
  const x1 = Math.min(Math.max(...boxes.map((b) => b.right)) - stage.left + pad, stage.width);
  const y1 = Math.min(Math.max(...boxes.map((b) => b.bottom)) - stage.top + pad, stage.height);
  const map = document.createElement("canvas");
  map.width = Math.ceil((x1 - x0) * DETAIL);
  map.height = Math.ceil((y1 - y0) * DETAIL);
  const ctx = map.getContext("2d", { willReadFrequently: true })!;
  // Letters are placed one by one from the real heading, so spacing and kerning match it exactly.
  for (const word of words) {
    const style = getComputedStyle(word);
    const text = word.firstChild as Text;
    const px = parseFloat(style.fontSize);
    // Set small and scaled up, so the font picks its sturdy small-size drawing like the heading does.
    const zoom = (px / 18) * DETAIL;
    ctx.font = `${style.fontWeight} 18px ${style.fontFamily}`;
    const range = document.createRange();
    [...text.data].forEach((letter, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const box = range.getBoundingClientRect();
      const m = ctx.measureText("H");
      const ascent = m.fontBoundingBoxAscent * (px / 18);
      const descent = m.fontBoundingBoxDescent * (px / 18);
      const baseline = box.top - stage.top + (box.height - ascent - descent) / 2 + ascent;
      ctx.setTransform(zoom, 0, 0, zoom, (box.left - stage.left - x0) * DETAIL, (baseline - y0) * DETAIL);
      ctx.fillText(letter.toUpperCase(), 0, 0);
    });
  }
  const { data } = ctx.getImageData(0, 0, map.width, map.height);
  let filled = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 110) filled++;
  // Finer dots where the screen can show them, and finer still for the smaller name on a phone.
  const finest = dpr <= 1.4 ? 1.2 : stage.width < 700 ? 0.68 : 0.85;
  const gap = Math.max(finest, Math.sqrt(filled / DETAIL ** 2 / most));
  const homes: number[] = [];
  for (let y = gap; y < y1 - y0 - gap; y += gap) {
    for (let x = gap; x < x1 - x0 - gap; x += gap) {
      const px = x + (Math.random() - 0.5) * gap * 0.7;
      const py = y + (Math.random() - 0.5) * gap * 0.7;
      const at = (Math.round(py * DETAIL) * map.width + Math.round(px * DETAIL)) * 4 + 3;
      if (data[at] > 110) homes.push(px + x0, py + y0);
    }
  }
  // Shuffled, so that drawing only the first part of the list thins the name evenly.
  for (let i = homes.length / 2 - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    for (const axis of [0, 1]) [homes[i * 2 + axis], homes[j * 2 + axis]] = [homes[j * 2 + axis], homes[i * 2 + axis]];
  }
  return { homes, gap };
}

function createDots(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!gl) throw new Error("WebGL2 is not available");
  const step = createProgram(gl, DOTS_BLANK, DOTS_STEP, ["vState"]);
  const paint = createProgram(gl, DOTS_FRAG, DOTS_VERT);
  const dots = gl.createBuffer();
  const states = [gl.createBuffer(), gl.createBuffer()];
  const arrays = states.map((state) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    [state, dots].forEach((buffer, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, FLOATS, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    return vao;
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  const feedback = gl.createTransformFeedback();
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let now = 0;
  let count = 0;
  let shown = 0;
  let gap = 1;
  let size = 1;
  let reach = 1;
  const view = { w: 1, h: 1 };

  /** On slower devices fewer, larger dots cover the same letters. */
  const ease = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, paced([2, 1.5, 1.25, 1]));
    const share = Math.min(Math.max(paced([1, 0.8, 0.65, 0.5]), 24000 / count), 1);
    canvas.width = Math.round(view.w * dpr);
    canvas.height = Math.round(view.h * dpr);
    shown = Math.round(count * share);
    size = (gap / Math.sqrt(share)) * dpr;
  };

  return {
    ease,
    fit(words: HTMLElement[], stage: DOMRect) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const small = stage.width < 700;
      const sampled = sample(words, stage, dpr, small ? 60000 : 150000);
      const { homes } = sampled;
      gap = sampled.gap;
      if (!homes.length) throw new Error("No letters to fill");
      [view.w, view.h] = [stage.width, stage.height];
      reach = small ? 46 : Math.min(Math.max(view.w * 0.055, 60), 100);
      count = homes.length / 2;
      ease();
      const layout = new Float32Array(count * FLOATS);
      const start = new Float32Array(count * FLOATS);
      for (let i = 0; i < count; i++) {
        const [x, y] = [homes[i * 2], homes[i * 2 + 1]];
        layout.set([x, y, (Math.random() * 1.3 - 0.15) * view.w, (Math.random() * 1.3 - 0.15) * view.h], i * FLOATS);
        start.set([x, y, 0, 0], i * FLOATS);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, dots);
      gl.bufferData(gl.ARRAY_BUFFER, layout, gl.STATIC_DRAW);
      for (const state of states) {
        gl.bindBuffer(gl.ARRAY_BUFFER, state);
        gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    move(join: number, dt: number, x: number, y: number, strength: number) {
      gl.useProgram(step.handle);
      gl.uniform1f(step.u.uJoin, join);
      gl.uniform1f(step.u.uDt, dt);
      gl.uniform1f(step.u.uReach, reach);
      gl.uniform3f(step.u.uHand, x, y, strength);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.bindVertexArray(arrays[now]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[1 - now]);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, shown);
      gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.disable(gl.RASTERIZER_DISCARD);
      now = 1 - now;
    },
    draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(paint.handle);
      gl.uniform2f(paint.u.uView, view.w, view.h);
      gl.uniform1f(paint.u.uSize, size);
      gl.bindVertexArray(arrays[now]);
      gl.drawArrays(gl.POINTS, 0, shown);
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** The name, made of tiny ink dots. They gather from everywhere, part around the pointer and drift home after it. */
export function DotName({ lines }: { lines: string[] }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const name = wrap.current!;
    const canvas = canvasRef.current!;
    const stage = canvas.closest<HTMLElement>("section")!;
    const words = [...name.querySelectorAll<HTMLElement>(".hero-line")];
    const mark = (state: "dots" | "type") => (name.dataset.name = state);
    if (prefersReducedMotion()) {
      mark("type");
      return;
    }

    let live = true;
    let dots: ReturnType<typeof createDots> | null = null;
    let raf = 0;
    let last = 0;
    let join = 0;
    let restAt = 0;
    let visible = true;
    let hand: { x: number; y: number } | null = null;
    let strength = 0;
    const at = { x: -999, y: -999 };

    const giveUp = () => {
      if (!live) return;
      cancelAnimationFrame(raf);
      raf = 0;
      dots = null;
      mark("type");
    };
    const frame = (now: number) => {
      reportFrame(now);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (hand) {
        const box = canvas.getBoundingClientRect();
        at.x = hand.x - box.left;
        at.y = hand.y - box.top;
      }
      strength = hand ? Math.min(strength + dt * 8, 1) : 0;
      if (join < 1) {
        join = Math.min(join + dt / JOIN, 1);
        dots!.move(join, dt, 0, 0, 0);
        restAt = now + 2500;
      } else {
        // Small even steps keep the springs steady when frames are slow.
        const steps = Math.max(1, Math.ceil(dt / 0.02));
        for (let i = 0; i < steps; i++) dots!.move(1, dt / steps, at.x, at.y, strength);
      }
      dots!.draw();
      // Everyone is home and nothing is touching them, so stop drawing until something does.
      raf = visible && now < restAt ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      restAt = performance.now() + 2500;
      if (!dots || !visible || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    /** The cursor only matters near the letters. Elsewhere the dots can stay asleep. */
    const near = (x: number, y: number) =>
      words.some((word) => {
        const box = word.getBoundingClientRect();
        return x > box.left - 120 && x < box.right + 120 && y > box.top - 120 && y < box.bottom + 120;
      });

    const start = async () => {
      await document.fonts.ready;
      if (!live) return;
      try {
        dots = createDots(canvas);
        dots.fit(words, stage.getBoundingClientRect());
        if (window.scrollY > window.innerHeight * 0.6) join = 1;
        mark("dots");
        wake();
      } catch {
        giveUp();
      }
    };

    // Wait for the intro to clear the stage.
    const busy = () => root.dataset.prelude === "play" || root.dataset.prelude === "reveal";
    const watcher = new MutationObserver(() => {
      if (busy()) return;
      watcher.disconnect();
      start();
    });
    if (busy()) watcher.observe(root, { attributes: true, attributeFilter: ["data-prelude"] });
    else start();

    let size = "";
    const resizer = new ResizeObserver(() => {
      const box = stage.getBoundingClientRect();
      const next = `${Math.round(box.width)}x${Math.round(box.height)}`;
      if (dots && size && next !== size) {
        try {
          dots.fit(words, box);
          wake();
        } catch {
          giveUp();
        }
      }
      size = next;
    });
    resizer.observe(stage);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    });
    seen.observe(stage);
    const stopPace = onPace(() => {
      dots?.ease();
      wake();
    });

    const onMove = (e: PointerEvent) => {
      hand = { x: e.clientX, y: e.clientY };
      if (raf || near(e.clientX, e.clientY)) wake();
    };
    const onGone = (e: PointerEvent) => {
      if (e.type === "pointerout" ? e.relatedTarget : e.pointerType === "mouse") return;
      hand = null;
      wake();
    };
    const gone = ["pointerup", "pointercancel", "pointerout"] as const;
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    gone.forEach((type) => window.addEventListener(type, onGone, { passive: true }));
    canvas.addEventListener("webglcontextlost", giveUp);

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      resizer.disconnect();
      seen.disconnect();
      stopPace();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("scroll", wake);
      gone.forEach((type) => window.removeEventListener(type, onGone));
      canvas.removeEventListener("webglcontextlost", giveUp);
      dots?.dispose();
    };
  }, []);

  return (
    <span ref={wrap} className="hero-name">
      {lines.map((line, i) => (
        <span key={line}>
          <span className={i ? "hero-line hero-line-2" : "hero-line"}>{line}</span>{" "}
        </span>
      ))}
      <canvas ref={canvasRef} className="hero-dots" aria-hidden="true" />
    </span>
  );
}

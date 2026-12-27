"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createFullscreenTriangle, createProgram } from "@/lib/gl";
import { prefersReducedMotion } from "@/lib/ink";
import { NOISE } from "@/three/shaders/noise";

const SECONDS = 1.5;

/** The picture arrives as liquid: a front runs down it, bending what is behind until the surface is calm. */
const WATER = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uImage;
uniform float uP, uTime, uAspect;
${NOISE}
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 q = vec2(uv.x, uv.y * uAspect);
  float fingers = fbm(q * vec2(5.0, 1.6) + vec2(0.0, -uTime * 0.5)) * 0.42 + fbm(q * 9.0 + 7.0) * 0.1;
  float front = uP * 1.62 - uv.y - fingers + 0.12;
  float wet = smoothstep(0.0, 0.012, front);
  // The surface settles from the front backwards.
  float unrest = (1.0 - smoothstep(0.0, 0.75, front)) * (1.0 - smoothstep(0.8, 1.0, uP));
  vec2 bend = vec2(fbm(q * 4.0 + uTime * 0.9), fbm(q * 4.0 + 31.0 - uTime * 0.8)) - 0.47;
  bend.y += sin(q.y * 26.0 - uTime * 9.0 + bend.x * 6.0) * 0.12;
  // The picture is ink on a transparent ground, so its alpha is the ink.
  vec4 tex = texture(uImage, clamp(uv + bend * unrest * 0.24, 0.0, 1.0));
  float ink = tex.a;
  // A dark lip runs ahead, and faint ripples cross the water behind it.
  float lip = (1.0 - smoothstep(0.004, 0.03, front)) * (1.0 - smoothstep(0.85, 1.0, uP));
  float ripple = smoothstep(0.75, 1.0, sin(front * 44.0 + bend.x * 13.0)) * unrest;
  vec3 col = mix(tex.rgb, vec3(0.043, 0.039, 0.035), max(lip, ripple));
  float alpha = max(ink, max(lip * 0.9, ripple * 0.3)) * wet;
  o = vec4(col * alpha, alpha);
}`;

/** Ink silhouette of the About section. It flows in as soon as the visitor scrolls to it. */
export function WaterPortrait() {
  const figure = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"wait" | "done">("wait");

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = figure.current!.querySelector("img")!;
    if (!canvas) return;
    if (prefersReducedMotion()) {
      setState("done");
      return;
    }
    let raf = 0;
    let live = true;
    let release = () => {};

    const flow = async () => {
      observer.disconnect();
      try {
        await image.decode();
        if (!live) return;
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
        if (!gl) throw new Error("WebGL2 is not available");
        const program = createProgram(gl, WATER);
        const quad = createFullscreenTriangle(gl);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(canvas.clientWidth * dpr);
        canvas.height = Math.round(canvas.clientHeight * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(program.handle);
        gl.uniform1i(program.u.uImage, 0);
        gl.uniform1f(program.u.uAspect, canvas.height / canvas.width);
        let start = 0;
        const frame = (now: number) => {
          start ||= now;
          const t = (now - start) / 1000;
          const p = Math.min(t / SECONDS, 1);
          gl.uniform1f(program.u.uP, 1 - Math.pow(1 - p, 1.7));
          gl.uniform1f(program.u.uTime, t);
          quad.draw();
          if (p < 1) raf = requestAnimationFrame(frame);
          else setState("done");
        };
        raf = requestAnimationFrame(frame);
      } catch {
        if (live) setState("done");
      }
    };

    // Starts as its top edge comes into view, so the visitor sees all of it.
    const observer = new IntersectionObserver(([e]) => e.isIntersecting && flow(), { rootMargin: "0px 0px -5% 0px" });
    observer.observe(figure.current!);

    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(raf);
      release();
    };
  }, []);

  return (
    <figure ref={figure} className="about-portrait" data-water={state}>
      <Image
        src="/images/ink-portrait.webp"
        width={900}
        height={1125}
        loading="eager"
        alt="Abstract ink silhouette of a head in profile, dissolving into water."
      />
      {state === "wait" && <canvas ref={canvasRef} aria-hidden="true" />}
    </figure>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, resetInk, setInk } from "@/lib/ink";
import { InkEngine } from "@/three/simulations/inkEngine";

/**
 * The shared liquid layer. It sits above the page, ignores pointer events and
 * is composited with `difference`, which is what turns type white under ink.
 */
export function InkLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"fluid" | "simple">("fluid");

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setMode(motion.matches ? "simple" : "fluid");
    motion.addEventListener("change", onChange);
    return () => motion.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (mode !== "fluid" || !canvas) {
      setInk(null);
      return;
    }
    let engine: InkEngine;
    try {
      if (prefersReducedMotion()) throw new Error("Reduced motion");
      engine = new InkEngine(canvas, window.matchMedia("(pointer: coarse)").matches);
    } catch {
      setMode("simple");
      return;
    }
    setInk(engine);

    const controller = new AbortController();
    const listen = { passive: true, signal: controller.signal } as const;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        const steps = e.getCoalescedEvents?.() ?? [];
        // A few intermediate points are enough to keep fast curves round.
        const stride = Math.max(1, Math.floor(steps.length / 4));
        for (let i = stride - 1; i < steps.length - 1; i += stride) engine.move(steps[i].clientX, steps[i].clientY);
        engine.move(e.clientX, e.clientY);
      },
      listen,
    );
    // Touch events, not pointer events: they keep arriving while the page scrolls.
    window.addEventListener("touchstart", (e) => {
      engine.lift();
      engine.drop(e.touches[0].clientX, e.touches[0].clientY, 0.8);
    }, listen);
    window.addEventListener("touchmove", (e) => engine.move(e.touches[0].clientX, e.touches[0].clientY), listen);
    window.addEventListener("touchend", () => engine.lift(), listen);
    window.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") engine.drop(e.clientX, e.clientY);
    }, listen);
    document.documentElement.addEventListener("mouseleave", () => engine.lift(), listen);

    let scrollY = window.scrollY;
    window.addEventListener("scroll", () => {
      engine.scroll(window.scrollY - scrollY);
      scrollY = window.scrollY;
    }, listen);
    document.addEventListener("visibilitychange", () => (document.hidden ? engine.pause() : engine.resume()), listen);

    let size = `${canvas.clientWidth}x${canvas.clientHeight}`;
    let timer = 0;
    const observer = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
      if (next === size) return;
      size = next;
      clearTimeout(timer);
      timer = window.setTimeout(() => engine.resize(), 120);
    });
    observer.observe(canvas);

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      setMode("simple");
    }, { signal: controller.signal });

    return () => {
      controller.abort();
      observer.disconnect();
      clearTimeout(timer);
      resetInk();
      engine.dispose();
    };
  }, [mode]);

  return mode === "fluid" ? <canvas ref={canvasRef} className="ink-layer" aria-hidden="true" /> : <SimpleInk />;
}

/** No WebGL or reduced motion: a still drop that keeps the local inversion, without the trail. */
function SimpleInk() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;
    const onMove = (e: PointerEvent) => {
      el.style.opacity = "1";
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    };
    const onLeave = () => (el.style.opacity = "0");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);
  return <div ref={ref} className="ink-simple" aria-hidden="true" />;
}

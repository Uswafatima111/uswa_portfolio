"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getInk, inkReady, wait } from "@/lib/ink";
import { PRELUDE_KEY } from "@/lib/prelude";
import { createPreludeScene, PRELUDE_SECONDS } from "@/three/scenes/preludeScene";

/** Longest wait for the ink layer before the page opens without an intro. */
const INK_PATIENCE = 2500;

/**
 * Water droplet, black orb, UF, then the liquid takes the whole screen. At
 * that moment the ink layer takes over: the hero underneath reads as ivory on
 * black, and draining the ink leaves the light page behind.
 */
export function Prelude() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [done, setDone] = useState(false);

  const release = useCallback(() => {
    document.documentElement.dataset.prelude = "done";
    try {
      sessionStorage.setItem(PRELUDE_KEY, "1");
    } catch {
      // Private browsing can refuse storage. The intro simply plays again next time.
    }
    setDone(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.prelude !== "play") {
      setDone(true);
      return;
    }
    const canvas = canvasRef.current!;
    let cancelled = false;
    let raf = 0;
    let scene: ReturnType<typeof createPreludeScene> | null = null;
    let skipped = false;
    let finish = () => {};

    let covered = false;

    const run = async () => {
      const ink = await Promise.race([inkReady(), wait(INK_PATIENCE).then(() => null)]);
      const family = getComputedStyle(root).getPropertyValue("--font-bodoni").trim() || "serif";
      await Promise.race([document.fonts.load(`italic 560 270px ${family}`, "UF"), wait(1200)]).catch(() => {});
      if (cancelled) return;
      try {
        if (!ink) throw new Error("No ink layer");
        scene = createPreludeScene(canvas, family);
      } catch {
        release();
        return;
      }
      ink.cover();
      covered = true;
      await new Promise<void>((resolve) => {
        finish = resolve;
        // The page must open even if the browser stops handing out frames.
        setTimeout(resolve, (PRELUDE_SECONDS + 2) * 1000);
        let start = 0;
        const frame = (now: number) => {
          start ||= now;
          const t = (now - start) / 1000;
          scene!.render(Math.min(t, PRELUDE_SECONDS));
          if (t >= PRELUDE_SECONDS) resolve();
          else raf = requestAnimationFrame(frame);
        };
        if (!skipped) raf = requestAnimationFrame(frame);
        else resolve();
      });
      cancelAnimationFrame(raf);
      if (cancelled) return;
      root.dataset.prelude = "reveal";
      if (!skipped) await wait(1150);
      if (cancelled) return;
      const live = getInk();
      release();
      await live?.drain(window.innerWidth * 0.62, window.innerHeight * 0.46, skipped ? 700 : 1300);
    };

    skipRef.current = () => {
      if (!covered) {
        cancelled = true;
        release();
        return;
      }
      skipped = true;
      finish();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skipRef.current();
    window.addEventListener("keydown", onKey);
    run();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      scene?.dispose();
    };
  }, [release]);

  if (done) return null;
  return (
    <div className="prelude">
      <canvas ref={canvasRef} className="prelude-canvas" aria-hidden="true" />
      <button type="button" className="prelude-skip" onClick={() => skipRef.current()}>
        Skip intro
      </button>
    </div>
  );
}

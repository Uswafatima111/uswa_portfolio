"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], body [data-cursor]";

/** What the cursor is called when it has nothing else to say. */
const NAME = "lil";

/** The nib: a ring that carries its name. It closes in, without the name, over links and buttons. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const el = ref.current;
    if (!el || !fine.matches) return;
    const root = document.documentElement;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      root.dataset.cursor = "nib";
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      const target = (e.target as Element | null)?.closest?.<HTMLElement>(INTERACTIVE);
      const label = target?.dataset.cursor ?? "";
      el.dataset.state = label ? "label" : target ? "ring" : "dot";
      if (labelRef.current && (label || !target)) labelRef.current.textContent = label || NAME;
    };
    const onLeave = () => delete root.dataset.cursor;
    window.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      root.removeEventListener("mouseleave", onLeave);
      onLeave();
    };
  }, []);

  return (
    <div ref={ref} className="nib" data-state="dot" aria-hidden="true">
      <i />
      <span ref={labelRef}>{NAME}</span>
    </div>
  );
}

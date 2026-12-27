"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { prefersReducedMotion } from "@/lib/ink";
import { RESUME_NAME } from "@/data/social";

/** Time for the ink to fill the switch and the page to start sliding out before the browser saves the file. */
const PRINT_MS = 1100;

/** A switch filled with ink. Sliding it over prints the resume out of a slot and downloads it. */
export function ResumeSwitch({ href }: { href: string }) {
  const [on, setOn] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  const timer = useRef(0);
  const grip = useRef<{ x: number; from: number; at: number; moved: boolean } | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flip = (next: boolean) => {
    setOn(next);
    clearTimeout(timer.current);
    if (next) timer.current = window.setTimeout(() => link.current?.click(), prefersReducedMotion() ? 0 : PRINT_MS);
  };

  // The knob follows the finger. A plain tap or key press flips it as well.
  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    grip.current = { x: e.clientX, from: on ? 1 : 0, at: on ? 1 : 0, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g) return;
    const track = e.currentTarget;
    const travel = track.clientWidth - track.clientHeight;
    if (Math.abs(e.clientX - g.x) > 6) g.moved = true;
    if (!g.moved) return;
    g.at = Math.min(Math.max(g.from + (e.clientX - g.x) / travel, 0), 1);
    track.dataset.held = "";
    track.style.setProperty("--at", String(g.at));
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    delete e.currentTarget.dataset.held;
    e.currentTarget.style.removeProperty("--at");
    if (g?.moved) {
      const next = g.at > 0.5;
      if (next !== on) flip(next);
      // The click that ends a slide comes right after and must not flip it back.
      setTimeout(() => (grip.current = null), 60);
    } else grip.current = null;
  };

  return (
    <div className="resume-machine" data-on={on || undefined}>
      <div className="resume-side">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Download my resume"
          className="resume-switch"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClick={() => !grip.current?.moved && flip(!on)}
        >
          <span className="resume-ink" />
          <span className="resume-word resume-word-off" aria-hidden="true">
            Slide me
          </span>
          <span className="resume-word resume-word-on" aria-hidden="true">
            All yours
          </span>
          <span className="resume-knob">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="resume-arrow" d="M16 6v15M9 15l7 7 7-7" />
              <path className="resume-tick" d="M8 17l6 6 11-13" pathLength="1" />
            </svg>
          </span>
        </button>
        <p className="resume-again" aria-live="polite">
          {on ? "Your download is starting. Nothing there? " : "Prefer a plain link? "}
          <a ref={link} href={href} download={RESUME_NAME}>
            Download the PDF
          </a>
        </p>
      </div>
      <div className="resume-printer" aria-hidden="true">
        <span className="resume-slot" />
        <div className="resume-window">
          <Image className="resume-page" src="/images/resume-page.webp" width={911} height={1287} alt="" />
        </div>
      </div>
    </div>
  );
}

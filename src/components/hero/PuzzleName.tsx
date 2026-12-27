"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/ink";

const FLIGHT = 1250;
const SPREAD = 750;

type Point = [number, number];

/** One side of a jigsaw piece, from a to b. `knob` is 1 or -1 for which way it bulges, 0 for a straight edge. */
function side([ax, ay]: Point, [bx, by]: Point, knob: number, size: number) {
  if (!knob) return `L${bx} ${by}`;
  const length = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
  const at = (along: number, out: number) =>
    `${(ax + ux * along * length + uy * out * knob * size).toFixed(1)} ${(ay + uy * along * length - ux * out * knob * size).toFixed(1)}`;
  return (
    `C${at(0.2, 0)} ${at(0.46, -0.06)} ${at(0.4, 0.06)}` +
    `C${at(0.35, 0.13)} ${at(0.32, 0.24)} ${at(0.5, 0.24)}` +
    `C${at(0.68, 0.24)} ${at(0.65, 0.13)} ${at(0.6, 0.06)}` +
    `C${at(0.54, -0.06)} ${at(0.8, 0)} ${bx} ${by}`
  );
}

/** Cuts one line of the name into pieces that carry real, selectable-size type, so the finished puzzle is the heading itself. */
function cut(line: HTMLElement, stage: HTMLElement) {
  const box = line.getBoundingClientRect();
  const base = stage.getBoundingClientRect();
  const rows = box.height > 120 ? 3 : 2;
  const cols = Math.max(4, Math.round(box.width / (box.height / rows)));
  const [w, h] = [box.width / cols, box.height / rows];
  const size = Math.min(w, h);
  const bleed = size * 0.3;
  const flip = () => (Math.random() < 0.5 ? 1 : -1);
  const right = Array.from({ length: rows }, () => Array.from({ length: cols }, flip));
  const below = Array.from({ length: rows }, () => Array.from({ length: cols }, flip));
  const pieces: { el: HTMLElement; x: number; y: number; order: number }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Outer pieces reach a little further, so no serif is trimmed.
      const x0 = bleed - (c === 0 ? size * 0.12 : 0);
      const y0 = bleed - (r === 0 ? size * 0.12 : 0);
      const x1 = bleed + w + (c === cols - 1 ? size * 0.12 : 0);
      const y1 = bleed + h + (r === rows - 1 ? size * 0.12 : 0);
      const path =
        `M${x0} ${y0}` +
        side([x0, y0], [x1, y0], r === 0 ? 0 : -below[r - 1][c], size) +
        side([x1, y0], [x1, y1], c === cols - 1 ? 0 : right[r][c], size) +
        side([x1, y1], [x0, y1], r === rows - 1 ? 0 : below[r][c], size) +
        side([x0, y1], [x0, y0], c === 0 ? 0 : -right[r][c - 1], size) +
        "Z";
      const el = document.createElement("div");
      const left = c * w - bleed;
      const top = r * h - bleed;
      el.className = "piece";
      el.style.cssText = `left:${box.left - base.left + left}px;top:${box.top - base.top + top}px;width:${w + bleed * 2}px;height:${h + bleed * 2}px`;
      const face = document.createElement("div");
      face.className = "piece-face";
      face.style.clipPath = `path("${path}")`;
      const type = document.createElement("span");
      type.className = "hero-line";
      type.textContent = line.textContent;
      type.style.cssText = `position:absolute;left:${-left}px;top:${-top}px;margin:0;white-space:nowrap`;
      face.append(type);
      el.append(face);
      el.insertAdjacentHTML("beforeend", `<svg width="100%" height="100%"><path d="${path}"/></svg>`);
      pieces.push({ el, x: box.left + left, y: box.top + top, order: (c + r * 0.6) / (cols + rows) });
    }
  }
  return pieces;
}

/** The name arrives as scattered jigsaw pieces that turn, find their neighbours and lock. */
export function PuzzleName({ lines }: { lines: string[] }) {
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const words = [...wrap.current!.querySelectorAll<HTMLElement>(".hero-line")];
    const stage = wrap.current!.closest<HTMLElement>("section")!;
    const show = () => words.forEach((word) => (word.dataset.puzzle = "done"));
    if (prefersReducedMotion() || window.scrollY > window.innerHeight * 0.6) {
      show();
      return;
    }

    let live = true;
    let table: HTMLElement | null = null;
    const play = async () => {
      await document.fonts.ready;
      if (!live) return;
      table = document.createElement("div");
      table.className = "puzzle";
      table.setAttribute("aria-hidden", "true");
      const pieces = words.flatMap((word) => cut(word, stage));
      table.append(...pieces.map((p) => p.el));
      stage.append(table);
      const flights = pieces.map(({ el, x, y, order }) => {
        const dx = Math.random() * window.innerWidth * 0.94 - x;
        const dy = Math.random() * window.innerHeight * 0.88 - y;
        const spin = (Math.random() - 0.5) * 420;
        return el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(0.4)`, opacity: 0 },
            { transform: `translate(${dx * 0.92}px, ${dy * 0.92}px) rotate(${spin * 0.85}deg) scale(1)`, opacity: 1, offset: 0.22, easing: "cubic-bezier(0.6, 0, 0.2, 1)" },
            // Hover just off the slot, then click home.
            { transform: `translate(${Math.sign(dx) * 9}px, ${Math.sign(dy) * 9}px) rotate(${Math.sign(spin) * 5}deg)`, opacity: 1, offset: 0.84, easing: "cubic-bezier(0.5, 0, 0.3, 1.5)" },
            { transform: "none", opacity: 1 },
          ],
          { duration: FLIGHT, delay: order * SPREAD + Math.random() * 90, fill: "both" },
        ).finished;
      });
      await Promise.all(flights).catch(() => {});
      if (!live) return;
      show();
      table.dataset.joined = "";
      setTimeout(() => table?.remove(), 700);
    };

    // Wait for the intro to clear the stage.
    const busy = () => root.dataset.prelude === "play" || root.dataset.prelude === "reveal";
    const watcher = new MutationObserver(() => {
      if (busy()) return;
      watcher.disconnect();
      play();
    });
    if (busy()) watcher.observe(root, { attributes: true, attributeFilter: ["data-prelude"] });
    else play();
    // Pieces are measured once. If the window changes size meanwhile, go straight to the heading.
    const onResize = () => {
      if (!table) return;
      show();
      table.remove();
    };
    window.addEventListener("resize", onResize);

    return () => {
      live = false;
      watcher.disconnect();
      window.removeEventListener("resize", onResize);
      table?.remove();
    };
  }, []);

  return (
    <span ref={wrap} className="hero-name">
      {lines.map((line, i) => (
        <span key={line}>
          <span className={i ? "hero-line hero-line-2" : "hero-line"} data-puzzle="wait">
            {line}
          </span>{" "}
        </span>
      ))}
    </span>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/ink";
import { reportFrame } from "@/lib/pace";

/**
 * A river of ink that winds past every entry. The visitor's scroll sails a
 * paper boat down it, and each stop comes ashore as the boat reaches it.
 */
export function Voyage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const river = useRef<SVGPathElement>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const boat = useRef<SVGSVGElement>(null);
  const [course, setCourse] = useState("");

  // Chart the river through the marker of every stop.
  useEffect(() => {
    const el = root.current!;
    const chart = () => {
      const base = el.getBoundingClientRect();
      const stops = [...el.querySelectorAll<HTMLElement>(".stop-mark")].map((mark) => {
        const box = mark.getBoundingClientRect();
        return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2 };
      });
      if (!stops.length) return;
      const narrow = window.matchMedia("(max-width: 820px)").matches;
      const swing = narrow ? 13 : Math.min(base.width * 0.052, 84);
      let d = `M${stops[0].x} 0`;
      let from = { x: stops[0].x, y: 0 };
      stops.forEach((to, i) => {
        const reach = (to.y - from.y) * 0.5;
        const out = i % 2 ? -swing : swing;
        d += `C${from.x + out} ${from.y + reach * 0.7} ${to.x + out} ${to.y - reach * 0.7} ${to.x} ${to.y}`;
        from = to;
      });
      d += `C${from.x + swing} ${from.y + 60} ${from.x - swing} ${base.height - 60} ${from.x} ${base.height}`;
      setCourse(d);
    };
    chart();
    const observer = new ResizeObserver(chart);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current!;
    const path = river.current!;
    if (!course) return;
    const stops = [...el.querySelectorAll<HTMLElement>(".stop")];
    const land = (li: HTMLElement) => (li.dataset.landed = "");
    const height = el.offsetHeight;
    // The course is read once. After that each frame only slides layers, which phones do without repainting.
    const total = path.getTotalLength();
    const count = Math.ceil(total / 8);
    const table = Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength((total * i) / count));
    const pointAt = (y: number) => {
      let low = 0;
      let high = count;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (table[mid].y < y) low = mid + 1;
        else high = mid;
      }
      const [a, b] = [table[Math.max(low - 1, 0)], table[low]];
      const t = b.y > a.y ? Math.min(Math.max((y - a.y) / (b.y - a.y), 0), 1) : 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, slope: b.x - a.x };
    };
    const sail = (y: number, now: number) => {
      const p = pointAt(y);
      // Leans with the current, never past upright.
      const lean = Math.max(-26, Math.min(26, p.slope * 3.9)) + Math.sin(now / 420) * 4;
      reveal.current!.style.transform = `translate3d(0, ${p.y - height}px, 0)`;
      path.ownerSVGElement!.style.transform = `translate3d(0, ${height - p.y}px, 0)`;
      boat.current!.style.transform = `translate3d(${p.x}px, ${p.y + Math.sin(now / 600) * 2.5}px, 0) rotate(${lean}deg)`;
    };
    if (prefersReducedMotion()) {
      stops.forEach(land);
      sail(height, 0);
      return;
    }

    const waiting = new Set(stops.filter((li) => !("landed" in li.dataset)).map((li) => ({ li, top: li.offsetTop })));
    let y = 0;
    let last = 0;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      reportFrame(now);
      const line = window.innerHeight * 0.62 - el.getBoundingClientRect().top;
      const goal = Math.min(Math.max(line, 0), height);
      // The same easing at any frame rate.
      y += (goal - y) * (1 - Math.exp(-Math.min(now - last, 100) / 177));
      last = now;
      sail(y, now);
      for (const stop of waiting) {
        if (stop.top >= Math.max(y, line - 80) + 40) continue;
        land(stop.li);
        waiting.delete(stop);
      }
    };
    const observer = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(frame);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [course]);

  return (
    <div ref={root} className="voyage">
      <svg className="voyage-river" aria-hidden="true">
        <path d={course} className="voyage-bed" />
      </svg>
      <div ref={reveal} className="voyage-reveal" aria-hidden="true">
        <svg className="voyage-river">
          <path ref={river} d={course} className="voyage-ink" />
        </svg>
      </div>
      <svg ref={boat} className="voyage-boat" width="2" height="2" aria-hidden="true">
        <path d="M-30 -6H30L18 13H-18Z" />
        <path d="M0 -36L17 -6H-17Z" />
        <path d="M0 -36V-6M-30 -6L-8 -17M30 -6L8 -17" />
      </svg>
      {children}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/ink";

/**
 * A river of ink that winds past every entry. The visitor's scroll sails a
 * paper boat down it, and each stop comes ashore as the boat reaches it.
 */
export function Voyage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const bed = useRef<SVGPathElement>(null);
  const river = useRef<SVGPathElement>(null);
  const boat = useRef<SVGGElement>(null);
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
      const narrow = base.width < 700;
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
    const total = path.getTotalLength();
    const sail = (at: number, now: number) => {
      const p = path.getPointAtLength(at);
      const q = path.getPointAtLength(Math.min(at + 12, total));
      // Leans with the current, never past upright.
      const lean = Math.max(-26, Math.min(26, (q.x - p.x) * 2.6)) + Math.sin(now / 420) * 4;
      path.style.strokeDasharray = `${at} ${total}`;
      boat.current?.setAttribute("transform", `translate(${p.x} ${p.y + Math.sin(now / 600) * 2.5}) rotate(${lean})`);
      return p.y;
    };
    if (prefersReducedMotion()) {
      stops.forEach(land);
      sail(total, 0);
      return;
    }

    // Lengths by height, so the boat keeps level with the reader however much the river bends.
    const table = Array.from({ length: 121 }, (_, i) => ({ at: (total * i) / 120, y: path.getPointAtLength((total * i) / 120).y }));
    let at = 0;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const line = window.innerHeight * 0.62 - el.getBoundingClientRect().top;
      const next = table.find((row) => row.y >= line);
      const goal = line <= 0 ? 0 : (next?.at ?? total);
      at += (goal - at) * 0.09;
      const y = sail(at, now);
      for (const li of stops) if (!("landed" in li.dataset) && li.offsetTop < Math.max(y, line - 80) + 40) land(li);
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
        <path ref={bed} d={course} className="voyage-bed" />
        <path ref={river} d={course} className="voyage-ink" />
        <g ref={boat} className="voyage-boat">
          <path d="M-30 -6H30L18 13H-18Z" />
          <path d="M0 -36L17 -6H-17Z" />
          <path d="M0 -36V-6M-30 -6L-8 -17M30 -6L8 -17" />
        </g>
      </svg>
      {children}
    </div>
  );
}

"use client";

import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "@/lib/ink";
import { pace } from "@/lib/pace";

const DEPTH = 50;
const SWELL = 15;
const STEP = 14;
const POUR_MS = 1100;

const ease = (v: number) => {
  const x = Math.min(Math.max(v, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * The sheet of liquid glass behind the tabs. It pours in from left to right, keeps a
 * slow swell along its lower edge, and gathers under the tab in use. Hovering
 * pulls the swell across and stirs the surface.
 */
export function TabWater({ list, current }: { list: RefObject<HTMLUListElement | null>; current: string | null }) {
  const glass = useRef<HTMLDivElement>(null);
  const body = useRef<SVGPathElement>(null);
  const under = useRef<SVGPathElement>(null);
  const sheen = useRef<SVGPathElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const active = useRef(current);
  const redraw = useRef(() => {});

  useEffect(() => {
    active.current = current;
    redraw.current();
  }, [current]);

  useEffect(() => {
    const ul = list.current!;
    const nav = ul.closest("nav")!;
    const still = prefersReducedMotion();
    const root = document.documentElement;
    let hovered: HTMLElement | null = null;
    let raf = 0;
    let last = 0;
    let pouredAt = still ? -Infinity : 0;
    let width = nav.clientWidth;
    let places = new Map<Element, { x: number; w: number }>();
    const swell = { x: 0, vx: 0, w: 90, size: 0, stir: 0 };

    const measure = () => {
      width = nav.clientWidth;
      const left = nav.getBoundingClientRect().left;
      places = new Map(
        [...ul.children].map((li) => {
          const box = li.getBoundingClientRect();
          return [li, { x: box.left - left + box.width / 2, w: box.width / 2 }];
        }),
      );
    };

    const edge = (now: number, front: number, phase: number, lift: number) => {
      const t = now / 1000;
      const points: string[] = [];
      for (let x = 0; x <= width + STEP; x += STEP) {
        const wave =
          Math.sin(x * 0.011 - t * 1.5 + phase) * 2.6 +
          Math.sin(x * 0.023 - t * 2.3 + phase * 2) * 1.6 +
          Math.sin(x * 0.047 + t * 3.1) * swell.stir * 3.2;
        const reach = (x - swell.x) / swell.w;
        const depth = DEPTH + (still ? 0 : wave) + swell.size * SWELL * Math.exp(-reach * reach * 1.6) + lift;
        // The leading edge thins out like liquid still finding its way.
        points.push(`${x} ${(depth * ease((front - x) / 220)).toFixed(1)}`);
      }
      return points.join("L");
    };

    const paint = (now: number) => {
      const front = ease((now - pouredAt) / POUR_MS) * (width + 240);
      const line = edge(now, front, 0, 0);
      const right = width + STEP * 2;
      const shape = `M0 -2L${line}L${right} -2Z`;
      body.current?.setAttribute("d", shape);
      if (glass.current) glass.current.style.clipPath = `path("${shape}")`;
      rim.current?.setAttribute("d", `M${line}`);
      sheen.current?.setAttribute("d", `M${edge(now, front, 0, -2.5)}`);
      under.current?.setAttribute("d", `M0 -2L${edge(now, front, 2.4, 6)}L${right} -2Z`);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const intro = root.dataset.prelude;
      if (intro === "play" || intro === "reveal") return;
      if (!pouredAt) {
        measure();
        pouredAt = now;
      }
      // The slow swell needs half the frames. The full rate is for when something moves.
      const busy = hovered || Math.abs(swell.vx) > 2 || swell.stir > 0.02 || now - pouredAt < POUR_MS + 200;
      if (!busy && now - last < (pace() > 1 ? 60 : 30)) return;
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      const tab = hovered ?? [...ul.children].find((li) => li.getAttribute("data-tab") === active.current);
      const place = tab && places.get(tab);
      if (place) {
        // Rise in place the first time, then travel like a loose spring.
        if (swell.size < 0.05) swell.x = place.x;
        swell.vx += ((place.x - swell.x) * 90 - swell.vx * 13) * dt;
        swell.w += (place.w + 26 - swell.w) * Math.min(dt * 8, 1);
      } else swell.vx *= 1 - Math.min(dt * 6, 1);
      swell.x += swell.vx * dt;
      swell.size += ((place ? 1 : 0) - swell.size) * Math.min(dt * 6, 1);
      swell.stir = Math.min(swell.stir + Math.abs(swell.vx) * dt * 0.006, 1) * (1 - Math.min(dt * 1.8, 1));
      paint(now);
    };

    // Reduced motion: the same shape, drawn once whenever something changes.
    redraw.current = () => {
      if (!still) return;
      const tab = [...ul.children].find((li) => li.getAttribute("data-tab") === active.current);
      const place = tab && places.get(tab);
      Object.assign(swell, place ? { x: place.x, w: place.w + 26, size: 1 } : { size: 0 });
      paint(0);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const li = (e.target as Element).closest("li");
      if (li && li !== hovered) swell.stir = Math.min(swell.stir + 0.45, 1);
      hovered = li;
    };
    const onLeave = () => (hovered = null);
    const resize = new ResizeObserver(() => {
      measure();
      redraw.current();
    });
    ul.addEventListener("pointerover", onOver);
    ul.addEventListener("pointerleave", onLeave);
    resize.observe(ul);

    // The bar does not exist on small screens, so it costs nothing there.
    const wide = window.matchMedia("(min-width: 821px)");
    const sync = () => {
      cancelAnimationFrame(raf);
      measure();
      if (wide.matches && !still) raf = requestAnimationFrame(frame);
      else redraw.current();
    };
    wide.addEventListener("change", sync);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      wide.removeEventListener("change", sync);
      ul.removeEventListener("pointerover", onOver);
      ul.removeEventListener("pointerleave", onLeave);
    };
  }, [list]);

  return (
    <>
      <div ref={glass} className="tab-glass" aria-hidden="true" />
      <svg className="tab-water" aria-hidden="true">
        <linearGradient id="tab-shine" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.4" />
        </linearGradient>
        <path ref={under} className="tab-water-under" />
        <path ref={body} fill="url(#tab-shine)" />
        <path ref={rim} className="tab-water-rim" />
        <path ref={sheen} className="tab-water-sheen" />
      </svg>
    </>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useInkNavigation } from "@/components/transitions/TransitionProvider";
import { InkLink } from "@/components/transitions/InkLink";
import { projects } from "@/data/projects";
import { loadArt } from "@/lib/covers";
import { prefersReducedMotion } from "@/lib/ink";
import { whenQuiet } from "@/lib/pace";
import { CoverArt } from "./CoverArt";

const loadStage = () => import("@/three/scenes/BookStage");
const BookStage = dynamic(loadStage, { ssr: false });

const mod = (n: number, m: number) => ((n % m) + m) % m;

function canRender3D() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export function SelectedWorks() {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef(0);
  const gesture = useRef<{ x: number; moved: boolean; id: number } | null>(null);
  const [position, setPosition] = useState(0);
  const [opening, setOpening] = useState<number | null>(null);
  const [mode, setMode] = useState<"idle" | "3d" | "flat">("idle");
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  const navigate = useInkNavigation();
  const active = mod(position, projects.length);
  const project = projects[active];

  // Load three.js only when the shelf is about to be seen, and stop drawing when it is not.
  useEffect(() => {
    const el = stage.current!;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setMode(!prefersReducedMotion() && canRender3D() ? "3d" : "flat");
        near.disconnect();
      },
      { rootMargin: "80% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => setRunning(e.isIntersecting));
    near.observe(el);
    visible.observe(el);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, []);

  // Fetch the 3D code and the covers while nothing else is going on, so arriving here does not stutter.
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || prefersReducedMotion()) return;
    let cancel = () => {};
    const timer = setTimeout(() => {
      cancel = whenQuiet(() => {
        loadStage().catch(() => {});
        projects.forEach((p) => loadArt(p.slug));
      });
    }, 5000);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, []);

  const step = (by: number) => opening === null && setPosition((p) => p + by);

  const goTo = (index: number) =>
    setPosition((p) => {
      let by = mod(index - p, projects.length);
      if (by > projects.length / 2) by -= projects.length;
      return p + by;
    });

  const open = useCallback(
    (index: number) => {
      const href = `/projects/${projects[index].slug}/`;
      if (mode !== "3d") {
        navigate(href);
        return;
      }
      if (opening !== null) return;
      setOpening(index);
      const box = stage.current!.getBoundingClientRect();
      setTimeout(() => navigate(href, { x: box.x + box.width * 0.56, y: box.y + box.height * 0.5 }), 1050);
      // If the visitor comes back, the book is closed again.
      setTimeout(() => setOpening(null), 4000);
    },
    [mode, navigate, opening],
  );

  const select = (index: number) => {
    if (gesture.current?.moved) return;
    if (index === active) open(index);
    else goTo(index);
  };

  const onDown = (e: PointerEvent) => {
    if (opening !== null || e.button !== 0) return;
    gesture.current = { x: e.clientX, moved: false, id: e.pointerId };
  };
  const onMove = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || e.buttons === 0) return;
    const dx = e.clientX - g.x;
    if (Math.abs(dx) > 8) g.moved = true;
    if (g.moved) drag.current = -dx / Math.max(stage.current!.clientWidth * 0.34, 180);
  };
  const onUp = () => {
    const offset = drag.current;
    drag.current = 0;
    if (Math.abs(offset) > 0.18) setPosition((p) => p + (Math.round(offset) || Math.sign(offset)));
    // The click that ends a drag arrives a few milliseconds later and has to see that it was one.
    const ended = gesture.current;
    setTimeout(() => gesture.current === ended && (gesture.current = null), 80);
  };

  return (
    <section id="works" className="works" aria-labelledby="works-title">
      <h2 id="works-title" className="works-title" data-reveal>
        Selected <em>Works</em>
      </h2>

      <div className="works-shelf">
        <button type="button" onClick={() => step(-1)} aria-label="Previous project" className="arrow arrow-prev">
          <Arrow flip />
        </button>
        <div
          ref={stage}
          className="works-stage"
          data-ready={ready || undefined}
          data-cursor={mode === "3d" ? "Drag" : undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={(e) => e.buttons > 0 && onUp()}
        >
          {mode === "3d" && (
            <BookStage
              projects={projects}
              position={position}
              drag={drag}
              opening={opening}
              running={running}
              onSelect={select}
              onReady={() => setReady(true)}
            />
          )}
          {mode === "flat" && (
            <ul className="works-flat">
              {projects.map((p, i) => (
                <li key={p.slug} data-active={i === active || undefined}>
                  <InkLink href={`/projects/${p.slug}/`} aria-label={`Open ${p.title}`}>
                    <CoverArt slug={p.slug} title={p.title} width={600} height={828} />
                  </InkLink>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Next project" className="arrow arrow-next">
          <Arrow />
        </button>
      </div>

      <div className="works-panel" data-open={opening !== null || undefined}>
        <div className="works-caption" aria-live="polite">
          <h3 key={project.slug}>{project.title}</h3>
          <p>{project.summary}</p>
          {project.demo && (
            <a className="textlink" href={project.demo} target="_blank" rel="noreferrer">
              Live demo<span className="sr-only"> of {project.title}</span>
            </a>
          )}
        </div>
        <div className="works-controls">
          <button type="button" className="button" onClick={() => open(active)}>
            Open {project.title}
          </button>
        </div>
      </div>
    </section>
  );
}

function Arrow({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 48 16" width="48" height="16" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M0 8h46M39 1.5 46.5 8 39 14.5" />
    </svg>
  );
}

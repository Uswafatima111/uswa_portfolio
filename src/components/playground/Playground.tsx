"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { playground } from "@/data/playground";
import type { PlaygroundProject } from "@/types/content";
import { prefersReducedMotion } from "@/lib/ink";
import { PlaygroundVisual } from "./visuals";

/** Resting pose of each block. Repeats when there are more projects than poses. */
const POSES = [
  { r: -5, y: 10, lean: 14 },
  { r: 3.5, y: 78, lean: -12 },
  { r: -2, y: -14, lean: 9 },
  { r: 6, y: 46, lean: -8 },
];

export function Playground() {
  return (
    <section id="playground" className="playground" aria-labelledby="playground-title">
      <div className="playground-head">
        <h2 id="playground-title" data-reveal>
          The <em>Playground</em>
        </h2>
        <p data-reveal>
          Smaller things, made to find out what happens. <span className="on-hover">Pick them up, throw them, turn them over.</span>
          <span className="on-touch">Tap one to turn it over.</span>
        </p>
      </div>
      <ul className="blocks">
        {playground.map((project, i) => (
          <Block key={project.id} project={project} index={i} />
        ))}
      </ul>
    </section>
  );
}

function Block({ project, index }: { project: PlaygroundProject; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [turned, setTurned] = useState(false);
  const hand = useRef({ x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, held: false, moved: false, raf: 0, at: 0 });
  const pose = POSES[index % POSES.length];

  const place = () => {
    const h = hand.current;
    ref.current?.style.setProperty("--x", `${h.x}px`);
    ref.current?.style.setProperty("--y", `${h.y}px`);
    ref.current?.style.setProperty("--swing", `${Math.max(-16, Math.min(16, h.vx * 0.9))}deg`);
  };

  const glide = () => {
    const h = hand.current;
    h.vx *= 0.93;
    h.vy *= 0.93;
    h.x += h.vx;
    h.y += h.vy;
    // Rebound softly from the edges of the section, so nothing gets lost.
    const box = ref.current!.getBoundingClientRect();
    const field = ref.current!.closest("section")!.getBoundingClientRect();
    if ((box.left < field.left && h.vx < 0) || (box.right > field.right && h.vx > 0)) h.vx *= -0.6;
    if ((box.top < field.top && h.vy < 0) || (box.bottom > field.bottom && h.vy > 0)) h.vy *= -0.6;
    place();
    if (Math.abs(h.vx) + Math.abs(h.vy) > 0.08) h.raf = requestAnimationFrame(glide);
    else {
      h.vx = h.vy = 0;
      place();
    }
  };

  const onDown = (e: PointerEvent<HTMLLIElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const h = hand.current;
    cancelAnimationFrame(h.raf);
    Object.assign(h, { held: true, moved: false, px: e.clientX, py: e.clientY, vx: 0, vy: 0, at: performance.now() });
  };
  const onMove = (e: PointerEvent<HTMLLIElement>) => {
    const h = hand.current;
    if (!h.held) {
      if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
      const box = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 26}deg`);
      e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 20}deg`);
      return;
    }
    const dx = e.clientX - h.px;
    const dy = e.clientY - h.py;
    if (!h.moved && Math.hypot(dx, dy) < 6) return;
    if (!h.moved) {
      h.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.held = "";
    }
    h.x += dx;
    h.y += dy;
    h.vx = h.vx * 0.5 + dx * 0.5;
    h.vy = h.vy * 0.5 + dy * 0.5;
    h.px = e.clientX;
    h.py = e.clientY;
    h.at = performance.now();
    place();
  };
  const onUp = (e: PointerEvent<HTMLLIElement>) => {
    const h = hand.current;
    if (!h.held) return;
    h.held = false;
    delete e.currentTarget.dataset.held;
    if (!h.moved) return;
    if (performance.now() - h.at > 90 || prefersReducedMotion()) h.vx = h.vy = 0;
    h.raf = requestAnimationFrame(glide);
    setTimeout(() => (h.moved = false), 80);
  };
  const turn = () => !hand.current.moved && setTurned((t) => !t);

  return (
    <li
      ref={ref}
      className="block"
      data-tone={index % 2 ? "ink" : "paper"}
      data-turned={turned || undefined}
      style={{ "--r": `${pose.r}deg`, "--rest": `${pose.y}px`, "--lean": `${pose.lean}deg`, "--i": index, "--colour": project.colour } as CSSProperties}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--rx");
        e.currentTarget.style.removeProperty("--ry");
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      <article className="block-float">
        <div className="block-body">
          <div className="face face-front" inert={turned}>
            <button type="button" className="face-turn" onClick={turn} aria-label={`Turn over ${project.name}`} data-cursor="Turn">
              <span className="face-visual">
                <PlaygroundVisual project={project} />
              </span>
              <span className="face-name">{project.name}</span>
              <span className="face-kind">{project.category}</span>
            </button>
          </div>
          <div className="face face-back" inert={!turned}>
            <h3>{project.name}</h3>
            {project.status && <p className="face-status">{project.status}</p>}
            <p>{project.description}</p>
            <p className="face-stack">{project.stack.join(", ")}</p>
            <div className="face-links">
              <a className="textlink" href={project.repository} target="_blank" rel="noreferrer">
                View code<span className="sr-only"> for {project.name} on GitHub</span>
              </a>
              {project.demo && (
                <a className="textlink" href={project.demo} target="_blank" rel="noreferrer">
                  Live demo
                </a>
              )}
              <button type="button" className="textlink" onClick={turn}>
                Turn back
              </button>
            </div>
          </div>
          <span className="side side-l" aria-hidden="true" />
          <span className="side side-r" aria-hidden="true" />
          <span className="side side-t" aria-hidden="true" />
          <span className="side side-b" aria-hidden="true" />
        </div>
      </article>
    </li>
  );
}

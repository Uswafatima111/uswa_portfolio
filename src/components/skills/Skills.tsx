"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { InkLink } from "@/components/transitions/InkLink";
import { playground } from "@/data/playground";
import { projects } from "@/data/projects";
import { skillCategories, skills } from "@/data/skills";
import type { Skill, SkillCategory } from "@/types/content";

const targets = [
  ...projects.map((p) => ({ id: p.slug as string, name: p.title, href: `/projects/${p.slug}/` })),
  ...playground.map((p) => ({ id: p.id, name: p.name, href: "#playground" })),
];

/** Type size follows how many projects use a skill. It says where it shows up, not how good someone is. */
const sizeOf = (s: Skill) => Math.min(s.projects.length, 3);

export function Skills() {
  const field = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<SkillCategory | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [threads, setThreads] = useState<string[]>([]);

  const focus = hovered ?? selected;
  const focused = useMemo(() => skills.find((s) => s.name === focus), [focus]);
  const lit = useCallback((s: Skill) => (focus ? s.name === focus : category ? s.categories.includes(category) : true), [focus, category]);
  const litProjects = useMemo(() => {
    if (focused) return new Set(focused.projects);
    if (category) return new Set(skills.filter((s) => s.categories.includes(category)).flatMap((s) => s.projects));
    return null;
  }, [focused, category]);

  const draw = useCallback(() => {
    const root = field.current;
    if (!root || !focused) {
      setThreads([]);
      return;
    }
    const base = root.getBoundingClientRect();
    const from = root.querySelector<HTMLElement>(`[data-skill="${CSS.escape(focused.name)}"]`)?.getBoundingClientRect();
    if (!from) return;
    setThreads(
      focused.projects.flatMap((id, i) => {
        const to = root.querySelector<HTMLElement>(`[data-project="${id}"]`)?.getBoundingClientRect();
        if (!to) return [];
        const stacked = to.top > from.bottom + 60 && to.left < from.right;
        const x1 = (stacked ? from.left + from.width / 2 : from.right) - base.left;
        const y1 = (stacked ? from.bottom : from.top + from.height / 2) - base.top;
        const x2 = to.left - base.left - 10;
        const y2 = to.top + to.height / 2 - base.top;
        const sag = 26 + i * 22;
        const mid = (x1 + x2) / 2;
        return [`M${x1} ${y1} C${mid} ${y1 + sag}, ${mid - 30} ${y2 + sag}, ${x2} ${y2}`];
      }),
    );
  }, [focused]);

  useLayoutEffect(draw, [draw]);
  useEffect(() => {
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [draw]);

  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div className="skills-head">
        <h2 id="skills-title" data-reveal>
          What the ink is <em>made of</em>
        </h2>
        <div className="skills-filter" role="group" aria-label="Filter skills by area" data-reveal>
          {skillCategories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => {
                setSelected(null);
                setCategory(category === c ? null : c);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div ref={field} className="skills-field" data-focus={focus || category ? "" : undefined}>
        <svg className="skills-threads" aria-hidden="true">
          {threads.map((d) => (
            <path key={d} d={d} pathLength={1} />
          ))}
        </svg>
        <ul className="skills-cloud" aria-label="Skills">
          {skills.map((s, i) => (
            <li key={s.name} style={{ "--i": i } as CSSProperties} data-size={sizeOf(s)} data-lit={lit(s) || undefined}>
              <button
                type="button"
                data-skill={s.name}
                aria-pressed={selected === s.name}
                onClick={() => {
                  setCategory(null);
                  setSelected(selected === s.name ? null : s.name);
                }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(s.name)}
                onPointerLeave={() => setHovered(null)}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="skills-projects">
          <p aria-live="polite">
            {focused
              ? focused.projects.length
                ? `${focused.name} is used in`
                : `${focused.name} is in the toolkit. No public project here uses it yet.`
              : category
                ? `${category} shows up in`
                : "Choose a skill to see where it was used."}
          </p>
          <ul>
            {targets.map((t) => (
              <li key={t.id} data-project={t.id} data-lit={!litProjects || litProjects.has(t.id) || undefined}>
                <InkLink href={t.href}>{t.name}</InkLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

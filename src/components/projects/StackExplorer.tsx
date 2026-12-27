"use client";

import { useState } from "react";
import type { Project } from "@/types/content";

/** Technologies on one side, architecture on the other. Choosing either lights up its counterpart. */
export function StackExplorer({ project }: { project: Project }) {
  const [tech, setTech] = useState(project.stack[0].name);
  const [node, setNode] = useState<string | null>(null);
  const current = project.stack.find((s) => s.name === tech)!;
  const activeNodes = node ? [node] : current.nodes;
  const nodeInfo = project.architecture.find((n) => n.id === node);
  const users = node ? project.stack.filter((s) => s.nodes.includes(node)) : [];

  return (
    <div className="explorer">
      <div className="explorer-stack" role="group" aria-label="Technologies">
        {project.stack.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={!node && s.name === tech}
            data-lit={(node ? s.nodes.includes(node) : s.name === tech) || undefined}
            onClick={() => {
              setNode(null);
              setTech(s.name);
            }}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="explorer-detail" aria-live="polite">
        <h3>{nodeInfo ? nodeInfo.label : current.name}</h3>
        <p>{nodeInfo ? `${nodeInfo.detail}. Built with ${users.map((u) => u.name).join(", ")}.` : current.role}</p>
      </div>

      <ol className="flow" aria-label="Architecture, in order">
        {project.architecture.map((n) => (
          <li key={n.id} data-lit={activeNodes.includes(n.id) || undefined}>
            <button type="button" aria-pressed={node === n.id} onClick={() => setNode(node === n.id ? null : n.id)}>
              <strong>{n.label}</strong>
              <span>{n.detail}</span>
            </button>
          </li>
        ))}
      </ol>
      {project.architectureNote && <p className="explorer-note">{project.architectureNote}</p>}
    </div>
  );
}

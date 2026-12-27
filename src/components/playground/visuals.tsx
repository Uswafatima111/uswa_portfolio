import Image from "next/image";
import type { PlaygroundProject } from "@/types/content";

export function PlaygroundVisual({ project }: { project: PlaygroundProject }) {
  if (project.visual === "muse") {
    return <Image src="/images/muse-studio.webp" width={1440} height={900} alt="" className="visual-shot" />;
  }
  if (project.visual === "brew") return <Cup />;
  if (project.visual === "ather") return <Strings />;
  return <Blot />;
}

function Cup() {
  const rings = Array.from({ length: 15 }, (_, i) => i);
  return (
    <svg viewBox="0 0 320 320" className="visual-cup" aria-hidden="true" fill="none" stroke="currentColor">
      {rings.map((i) => (
        <ellipse key={i} cx="150" cy={134 + i * 9} rx={(92 - Math.pow(i / 14, 2.6) * 44).toFixed(2)} ry={(25 - Math.pow(i / 14, 2) * 11).toFixed(2)} strokeWidth={1.1 + i * 0.1} />
      ))}
      <ellipse cx="150" cy="134" rx="78" ry="19" fill="currentColor" />
      <path d="M241 152c44-10 56 62-22 66" strokeWidth="7" strokeLinecap="round" />
      <g className="steam" strokeWidth="2.4" strokeLinecap="round">
        <path d="M122 104c-18-22 16-32 0-60" />
        <path d="M152 98c-20-26 18-38 0-72" />
        <path d="M182 104c-18-22 16-32 0-60" />
      </g>
    </svg>
  );
}

/** One string per note, C to B. A fingertip has just let go of one. */
function Strings() {
  return (
    <svg viewBox="0 0 320 320" className="visual-strings" aria-hidden="true" fill="none" stroke="currentColor">
      {[0, 1, 2, 4, 5, 6].map((i) => (
        <path key={i} d={`M${52 + i * 36} 0V320`} strokeWidth={3.4 - i * 0.35} />
      ))}
      {[62, 40, 20, -20, -40].map((bend) => (
        <path key={bend} d={`M160 0Q${160 + bend} 150 160 320`} strokeWidth={bend === 62 ? 3 : 1} />
      ))}
      <circle cx="205" cy="154" r="17" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Blot() {
  return (
    <svg viewBox="0 0 320 320" className="visual-blot" aria-hidden="true">
      <filter id="blot-edge" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="8" />
        <feDisplacementMap in="SourceGraphic" scale="96" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <text x="160" y="212" textAnchor="middle" className="blot-type blot-type-dark">UF</text>
      <clipPath id="blot-clip">
        <rect width="320" height="320" />
      </clipPath>
      <g clipPath="url(#blot-clip)">
        <g filter="url(#blot-edge)" fill="currentColor">
          <circle cx="222" cy="184" r="78" />
          <circle cx="126" cy="258" r="20" />
          <circle cx="280" cy="70" r="13" />
        </g>
      </g>
      <text x="160" y="212" textAnchor="middle" className="blot-type blot-type-invert">UF</text>
    </svg>
  );
}

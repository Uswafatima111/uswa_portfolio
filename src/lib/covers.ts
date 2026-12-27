import type { ProjectSlug } from "@/types/content";

/** Procedural cover art in ink, with one neon line around each book. The same drawings dress the 3D books and the case-study heroes. */

const INK = "#0b0a09";
const PAPER = "#f2eee6";
const SILVER = "#d6d1c7";

type Field = (x: number, y: number) => number;

function makeNoise(seed: number): Field {
  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const value: Field = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
    const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  return (x, y) => value(x, y) * 0.6 + value(x * 2.1 + 5, y * 2.1) * 0.28 + value(x * 4.3, y * 4.3 + 9) * 0.12;
}

/** Marching squares, drawn as loose segments. Field coordinates run 0..1 by 0..aspect. */
function contour(ctx: CanvasRenderingContext2D, w: number, field: Field, aspect: number, levels: number[], width: (i: number) => number) {
  const cols = 200;
  const rows = Math.round(cols * aspect);
  const grid = new Float32Array((cols + 1) * (rows + 1));
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) grid[j * (cols + 1) + i] = field(i / cols, (j / rows) * aspect);
  const cell = w / cols;
  levels.forEach((level, n) => {
    ctx.beginPath();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = grid[j * (cols + 1) + i] - level;
        const b = grid[j * (cols + 1) + i + 1] - level;
        const c = grid[(j + 1) * (cols + 1) + i + 1] - level;
        const d = grid[(j + 1) * (cols + 1) + i] - level;
        const hits: [number, number][] = [];
        if (a > 0 !== b > 0) hits.push([i + a / (a - b), j]);
        if (b > 0 !== c > 0) hits.push([i + 1, j + b / (b - c)]);
        if (c > 0 !== d > 0) hits.push([i + 1 - c / (c - d), j + 1]);
        if (d > 0 !== a > 0) hits.push([i, j + 1 - d / (d - a)]);
        for (let k = 0; k + 1 < hits.length; k += 2) {
          ctx.moveTo(hits[k][0] * cell, hits[k][1] * cell);
          ctx.lineTo(hits[k + 1][0] * cell, hits[k + 1][1] * cell);
        }
      }
    }
    ctx.lineWidth = width(n) * (w / 900);
    ctx.stroke();
  });
}

const range = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

function pulmolens(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const noise = makeNoise(3);
  const aspect = h / w;
  const cy = aspect * 0.47;
  // Two domed lobes: round at the apex, widest near the base, notched for the heart on one side.
  const lung = (x: number, y: number, side: number) => {
    const u = (x - 0.5) * side;
    const v = (y - cy) / 0.4;
    const width = 0.142 + 0.03 * Math.tanh((v + 0.35) * 2);
    const centre = 0.196 + 0.018 * Math.tanh((v + 0.3) * 1.8);
    const base = v > 0 ? v * (1 + 0.55 * (0.2 - u)) : v;
    const heart = side > 0 ? 0.42 * Math.exp(-((u - 0.055) ** 2) / 0.0022 - (v - 0.32) ** 2 / 0.09) : 0;
    return 1 - Math.pow(Math.pow(Math.abs((u - centre) / width), 2.1) + Math.pow(Math.abs(base), 2.7), 1 / 2.6) - heart;
  };
  const field: Field = (x, y) => {
    const n = noise(x * 5, y * 5) - 0.5;
    return Math.max(lung(x, y, 1), lung(x, y, -1)) + n * 0.2;
  };
  const levels = range(26, -0.5, 0.9);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PAPER;
  contour(ctx, w, field, aspect, levels, (i) => (i < 9 ? 0.5 + i * 0.05 : 1.5));

  const [lx, ly, lr] = [w * 0.69, h * 0.55, w * 0.18];
  ctx.save();
  ctx.beginPath();
  ctx.arc(lx, ly, lr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  // The lens inverts and magnifies what is under it.
  ctx.translate(lx, ly);
  ctx.scale(1.45, 1.45);
  ctx.translate(-lx, -ly);
  ctx.strokeStyle = INK;
  contour(ctx, w, field, aspect, levels, (i) => (i < 9 ? 0.6 : 1.7));
  ctx.restore();
}

function maris(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const noise = makeNoise(11);
  const s = w / 900;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const angle = (x: number, y: number) => -0.62 + (noise((x / w) * 2.6, (y / w) * 2.6) - 0.5) * 4.4;

  ctx.strokeStyle = INK;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 1500; i++) {
    let x = random() * w * 1.2 - w * 0.1;
    let y = random() * h * 1.1 - h * 0.05;
    const steps = 18 + random() * 50;
    ctx.globalAlpha = 0.16 + random() * 0.5;
    ctx.lineWidth = (0.5 + random() * 0.9) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < steps; k++) {
      const a = angle(x, y);
      x += Math.cos(a) * 5 * s;
      y += Math.sin(a) * 5 * s;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const [cx, cy] = [w * 0.66, h * 0.36];
  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const n = noise(Math.cos(a) * 1.7 + 4, Math.sin(a) * 1.7 + 4);
    const r = w * (0.10 + n * 0.24);
    const x = cx + Math.cos(a - 0.6) * r * 1.35;
    const y = cy + Math.sin(a - 0.6) * r * 0.82;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.fill();

  // The drift, traced back to an origin zone.
  const [ox, oy] = [w * 0.25, h * 0.7];
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(ox, oy, w * 0.105, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2 * s;
  ctx.stroke();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 13 * s;
  const path = new Path2D(`M ${cx - w * 0.1} ${cy + h * 0.05} C ${w * 0.5} ${h * 0.56}, ${w * 0.4} ${h * 0.52}, ${ox} ${oy}`);
  ctx.stroke(path);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4 * s;
  ctx.setLineDash([2 * s, 12 * s]);
  ctx.lineCap = "round";
  ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(ox, oy, 9 * s, 0, Math.PI * 2);
  ctx.fill();
}

function amma(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const noise = makeNoise(23);
  const aspect = h / w;
  ctx.fillStyle = SILVER;
  ctx.fillRect(0, 0, w, h);
  const cy = aspect * 0.48;
  const field: Field = (x, y) => {
    const big = Math.hypot(x - 0.5, (y - cy) * 0.86);
    const small = Math.hypot(x - 0.565, y - cy - 0.1);
    const blend = Math.exp(-small * small * 26);
    return big * (1 - blend * 0.75) + small * blend * 0.9 + (noise(x * 3.2, y * 3.2) - 0.5) * 0.16 * Math.min(big * 2.4, 1);
  };
  ctx.strokeStyle = INK;
  contour(ctx, w, field, aspect, range(34, 0.085, 0.72), (i) => 4.6 * Math.exp(-i / 9) + 0.7);
  const [x, y] = [w * 0.565, w * (cy + 0.1)];
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, w * 0.072, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(x - w * 0.02, y - w * 0.022, w * 0.011, 0, Math.PI * 2);
  ctx.fill();
}

const ART: Record<ProjectSlug, { draw: typeof pulmolens; text: string; ground: string; neon: string }> = {
  pulmolens: { draw: pulmolens, text: PAPER, ground: INK, neon: "#ffb300" },
  maris: { draw: maris, text: INK, ground: PAPER, neon: "#00c8a0" },
  amma: { draw: amma, text: INK, ground: SILVER, neon: "#ff4d6d" },
};

export const coverTone = (slug: ProjectSlug) => ART[slug];

/** A lit tube just inside the edge: a wide glow, the colour, then a pale core. */
function neonLine(ctx: CanvasRenderingContext2D, colour: string, w: number, h: number, inset: number, width: number) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.shadowColor = colour;
  ctx.lineWidth = width;
  for (const blur of [width * 5, width * 2]) {
    ctx.shadowBlur = blur;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = width * 0.3;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.restore();
}

export function drawArt(ctx: CanvasRenderingContext2D, slug: ProjectSlug, w: number, h: number) {
  ctx.save();
  ART[slug].draw(ctx, w, h);
  ctx.restore();
}

export const displayFamily = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--font-bodoni").trim() || "serif";

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, font: (px: number) => string) {
  ctx.font = font(size);
  const measured = ctx.measureText(text).width;
  const px = measured > max ? (size * max) / measured : size;
  ctx.font = font(px);
  return px;
}

/** Bodoni's hairlines vanish at book size and at an angle, so titles get a heavier cut and a thin outline. */
function sturdyText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number) {
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = px * 0.028;
  ctx.lineJoin = "round";
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

export function drawCover(ctx: CanvasRenderingContext2D, slug: ProjectSlug, title: string, w: number, h: number) {
  drawArt(ctx, slug, w, h);
  const { text, ground, neon } = coverTone(slug);
  const family = displayFamily();
  const band = h * 0.2;
  ctx.fillStyle = ground;
  ctx.fillRect(0, h - band, w, band);
  ctx.fillStyle = text;
  ctx.textBaseline = "alphabetic";
  const size = fitText(ctx, title, w * 0.82, w * 0.2, (px) => `700 ${px}px ${family}`);
  sturdyText(ctx, title, w * 0.09, h - band * 0.34, size);
  // Hinge shadow, so it reads as a bound cover.
  const hinge = ctx.createLinearGradient(0, 0, w * 0.075, 0);
  hinge.addColorStop(0, "rgba(0,0,0,.28)");
  hinge.addColorStop(0.55, "rgba(255,255,255,.06)");
  hinge.addColorStop(0.75, "rgba(0,0,0,.24)");
  hinge.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hinge;
  ctx.fillRect(0, 0, w * 0.075, h);
  neonLine(ctx, neon, w, h, w * 0.018, w * 0.014);
}

export function drawSpine(ctx: CanvasRenderingContext2D, slug: ProjectSlug, title: string, w: number, h: number) {
  const { text, ground, neon } = coverTone(slug);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  neonLine(ctx, neon, w, h, w * 0.07, w * 0.06);
  ctx.fillStyle = text;
  ctx.translate(w / 2, h * 0.08);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = "middle";
  ctx.font = `700 ${w * 0.5}px ${displayFamily()}`;
  sturdyText(ctx, title, 0, 0, w * 0.5);
}

export function drawInside(ctx: CanvasRenderingContext2D, title: string, subtitle: string, w: number, h: number) {
  const family = displayFamily();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const gutter = ctx.createLinearGradient(0, 0, w * 0.16, 0);
  gutter.addColorStop(0, "rgba(11,10,9,.32)");
  gutter.addColorStop(1, "rgba(11,10,9,0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(0, 0, w * 0.16, h);
  ctx.fillStyle = INK;
  const size = fitText(ctx, title, w * 0.76, w * 0.19, (px) => `700 ${px}px ${family}`);
  sturdyText(ctx, title, w * 0.13, h * 0.47, size);
  const small = fitText(ctx, subtitle, w * 0.76, w * 0.058, (px) => `italic 600 ${px}px ${family}`);
  sturdyText(ctx, subtitle, w * 0.13, h * 0.53, small);
  ctx.font = `italic 560 ${w * 0.07}px ${family}`;
  ctx.fillText("UF", w * 0.13, h * 0.93);
}

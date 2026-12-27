import type { InkEngine } from "@/three/simulations/inkEngine";

/**
 * Handle to the one ink layer. It is null when WebGL is missing or the visitor
 * prefers reduced motion, so callers always need a plain path as well.
 */
let engine: InkEngine | null = null;
const waiting = new Set<(e: InkEngine | null) => void>();
let settled = false;

export function setInk(next: InkEngine | null) {
  engine = next;
  settled = true;
  waiting.forEach((resolve) => resolve(next));
  waiting.clear();
}

/** The layer is restarting. Hold new callers until it reports back. */
export function resetInk() {
  engine = null;
  settled = false;
}

export const getInk = () => engine;

/** Resolves once the layer has either started or given up. */
export function inkReady(): Promise<InkEngine | null> {
  return settled ? Promise.resolve(engine) : new Promise((resolve) => waiting.add(resolve));
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

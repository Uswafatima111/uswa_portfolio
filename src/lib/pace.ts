/**
 * Keeps the site smooth on every device. Each running effect reports its frames
 * here; when they stay slow, everything steps down to a lighter setting
 * together. Lighter means fewer pixels behind the same picture, never a
 * different design.
 */
export const LEVELS = 4;

const KEY = "uf-pace";
const WINDOW = 45;
/** Slower than about 43 frames a second counts as slow. */
const SLOW_MS = 23;

let level = 0;
let locked = false;
let last = 0;
let resting = 0;
let gaps: number[] = [];
let cappedFrom: number | null = null;
const listeners = new Set<(level: number) => void>();

try {
  level = Math.min(Math.max(Number(sessionStorage.getItem(KEY)) || 0, 0), LEVELS - 1);
} catch {
  // Storage can be refused. The site then measures again on every page.
}

const set = (next: number) => {
  level = next;
  resting = 20;
  try {
    sessionStorage.setItem(KEY, String(next));
  } catch {}
  listeners.forEach((tell) => tell(next));
};

/** 0 is full detail, LEVELS - 1 the lightest. */
export const pace = () => level;

/** Picks the entry of a list that belongs to the current level. */
export const paced = <T>(options: readonly T[]) => options[Math.min(level, options.length - 1)];

export function onPace(tell: (level: number) => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

/** Called by every animation loop with its frame timestamp. Loops sharing a frame count once. */
export function reportFrame(now: number) {
  const gap = now - last;
  if (gap <= 0) return;
  last = now;
  // A longer pause means nothing was animating, not that a frame was slow.
  if (locked || gap > 400) return;
  if (resting > 0) {
    resting--;
    return;
  }
  gaps.push(gap);
  if (gaps.length < WINDOW) return;
  const sorted = gaps.sort((a, b) => a - b);
  const middle = sorted[WINDOW >> 1];
  // Battery savers hold every page at an even 30 frames a second, however light it is.
  const capped = middle > 31 && middle < 36 && sorted[WINDOW - 5] - sorted[4] < 5;
  gaps = [];
  if (middle < SLOW_MS) {
    cappedFrom = null;
    return;
  }
  if (!capped) cappedFrom = null;
  else cappedFrom ??= level;
  if (level < LEVELS - 1) set(level + 1);
  else if (capped && cappedFrom !== null && cappedFrom < level) {
    // Nothing made a difference, so it is the browser's limit. Bring the detail back.
    locked = true;
    set(cappedFrom);
  }
}

/** Runs work when the browser has a quiet moment, so it never lands in the middle of a scroll. */
export function whenQuiet(work: () => void, timeout = 4000) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(work, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(work, 300);
  return () => clearTimeout(id);
}

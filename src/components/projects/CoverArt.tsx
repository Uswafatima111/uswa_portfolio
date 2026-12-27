"use client";

import { useEffect, useRef } from "react";
import { drawArt, drawCover, displayFamily } from "@/lib/covers";
import type { ProjectSlug } from "@/types/content";

interface Props {
  slug: ProjectSlug;
  title?: string;
  width: number;
  height: number;
  className?: string;
}

/** Draws a project's cover once. Decorative, so it stays out of the accessibility tree. */
export function CoverArt({ slug, title, width, height, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const draw = () => {
      const ctx = ref.current?.getContext("2d");
      if (!live || !ctx) return;
      if (title) drawCover(ctx, slug, title, width, height);
      else drawArt(ctx, slug, width, height);
    };
    if (title) document.fonts.load(`500 100px ${displayFamily()}`, title).then(draw, draw);
    else draw();
    return () => {
      live = false;
    };
  }, [slug, title, width, height]);
  return <canvas ref={ref} width={width} height={height} className={className} aria-hidden="true" />;
}

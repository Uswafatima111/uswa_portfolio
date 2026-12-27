"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useInkNavigation } from "./TransitionProvider";

/** A normal link that travels through ink when it leads to another page. */
export function InkLink({ href, onClick, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const navigate = useInkNavigation();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (new URL(href, window.location.href).pathname === window.location.pathname) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    // Keyboard activation has no pointer position, so start from the link itself.
    navigate(href, e.detail ? { x: e.clientX, y: e.clientY } : { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  };
  return <Link href={href} onClick={handle} {...rest} />;
}

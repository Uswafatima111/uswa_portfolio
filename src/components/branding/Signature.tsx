"use client";

import { usePathname } from "next/navigation";
import { InkLink } from "@/components/transitions/InkLink";
import { getInk } from "@/lib/ink";

/** UF, signed in the margin of every page. */
export function Signature() {
  const pathname = usePathname();
  return (
    <InkLink
      href="/"
      className="signature chrome"
      aria-label="UF, back to the homepage"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        getInk()?.drop(box.x + box.width / 2, box.y + box.height / 2);
        if (pathname === "/") {
          e.preventDefault();
          window.scrollTo({ top: 0 });
          window.history.replaceState(null, "", "/");
        }
      }}
    >
      <span aria-hidden="true">U</span>
      <span aria-hidden="true">F</span>
    </InkLink>
  );
}

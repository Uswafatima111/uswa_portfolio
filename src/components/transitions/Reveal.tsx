"use client";

import { useEffect } from "react";

/** Marks every [data-reveal] element once it enters the viewport. CSS does the rest. */
export function RevealObserver({ watch }: { watch?: string }) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -4% 0px" },
    );
    document.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => observer.observe(el));
    // Small looping animations pause while their section is out of sight.
    const rest = new IntersectionObserver((entries) =>
      entries.forEach((e) => e.target.toggleAttribute("data-rest", !e.isIntersecting)),
    );
    document.querySelectorAll("main > section, .page > section").forEach((el) => rest.observe(el));
    return () => {
      observer.disconnect();
      rest.disconnect();
    };
  }, [watch]);
  return null;
}

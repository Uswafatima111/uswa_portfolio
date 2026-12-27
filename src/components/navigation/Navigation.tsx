"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InkLink } from "@/components/transitions/InkLink";
import { profile, RESUME_NAME } from "@/data/social";
import { TabWater } from "./TabWater";

const LINKS = [
  { id: "about", label: "About" },
  { id: "works", label: "Selected Works" },
  { id: "playground", label: "Playground" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];

export function Navigation() {
  const pathname = usePathname();
  const [current, setCurrent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const tabs = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setCurrent(null);
    if (pathname !== "/") return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    document.querySelectorAll("main > section[id]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  // The small-screen menu button steps aside while reading down the page.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setAway(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = () => menu.current?.close();
  const links = (onClick?: () => void) =>
    LINKS.map(({ id, label }) => (
      <li key={id} data-tab={id}>
        <InkLink href={`/#${id}`} onClick={onClick} aria-current={current === id ? "true" : undefined}>
          {label}
        </InkLink>
      </li>
    ));

  const social = (
    <ul className="masthead-social">
      <li>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </li>
      <li>
        <a href={profile.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
      </li>
      {profile.resume && (
        <li>
          <a href={profile.resume} download={RESUME_NAME}>
            Resume<span className="sr-only">, download PDF</span>
          </a>
        </li>
      )}
    </ul>
  );

  return (
    <>
      <header className="masthead chrome" data-away={away || undefined}>
        <nav aria-label="Main" className="masthead-links">
          <TabWater list={tabs} current={current} />
          <ul ref={tabs} className="masthead-tabs">
            {links()}
          </ul>
        </nav>
        {social}
        <button
          type="button"
          className="masthead-menu"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            menu.current?.showModal();
            setOpen(true);
          }}
        >
          Menu
        </button>
      </header>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <button type="button" className="menu-close" onClick={close}>
          Close
        </button>
        <nav aria-label="Main, small screens">
          <ul>{links(close)}</ul>
        </nav>
        <span className="menu-mark" aria-hidden="true">
          UF
        </span>
      </dialog>
    </>
  );
}

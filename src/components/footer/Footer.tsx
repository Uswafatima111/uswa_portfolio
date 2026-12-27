"use client";

import { getInk } from "@/lib/ink";
import { profile } from "@/data/social";

export function Footer() {
  return (
    <footer className="footer">
      <p className="footer-name">USWA FATIMA</p>
      <p className="footer-mark" aria-hidden="true">
        UF
      </p>
      <div className="footer-links">
        <a href={profile.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <button
          type="button"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            getInk()?.drop(box.x + box.width / 2, box.y, 1.6);
            window.scrollTo({ top: 0 });
          }}
        >
          Back to top
        </button>
      </div>
      <p className="footer-legal">&copy; {new Date().getFullYear()} Uswa Fatima</p>
    </footer>
  );
}

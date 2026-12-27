"use client";

import Image from "next/image";
import { useState } from "react";
import { Magnetic } from "@/components/transitions/Magnetic";
import { profile, RESUME_NAME } from "@/data/social";

export function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  const [user, host] = profile.email.split("@");
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <Image className="ink-edge" src="/images/ink-edge.webp" width={1800} height={460} alt="" />
      <div className="contact-body">
        <h2 id="contact-title" data-reveal>
          Have something in mind? <em>Write to me.</em>
        </h2>
        <a className="contact-mail" href={`mailto:${profile.email}`} data-reveal>
          {user}
          <wbr />@{host}
        </a>
        <div className="contact-links" data-reveal>
          <Magnetic>
            <button type="button" className="button button-light" onClick={copy}>
              <span aria-live="polite">{copied ? "Address copied" : "Copy address"}</span>
            </button>
          </Magnetic>
          <a className="textlink" href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="textlink" href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          {profile.resume && (
            <a className="textlink" href={profile.resume} download={RESUME_NAME}>
              Download resume
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

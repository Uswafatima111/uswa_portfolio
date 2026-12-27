import { profile } from "@/data/social";
import { ResumeSwitch } from "./ResumeSwitch";

export function Resume() {
  if (!profile.resume) return null;
  return (
    <section id="resume" className="resume" aria-labelledby="resume-title">
      <h2 id="resume-title" data-reveal>
        The <span className="unbroken">one-page</span> <em>version</em>
      </h2>
      <ResumeSwitch href={profile.resume} />
    </section>
  );
}

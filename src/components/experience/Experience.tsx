import { experience } from "@/data/experience";
import { Voyage } from "./Voyage";

export function Experience() {
  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <h2 id="experience-title" data-reveal>
        Experience <em>&amp;</em> research
      </h2>
      <Voyage>
        <ol className="stops">
          {experience.map((e) => (
            <li key={e.title} className="stop">
              <span className="stop-mark" aria-hidden="true" />
              <article className="stop-card">
                <p className="stop-kind">{e.kind}</p>
                {e.period && <p className="stop-period">{e.period}</p>}
                <h3>{e.title}</h3>
                <p className="stop-org">{e.organisation}</p>
                {e.points?.map((p) => (
                  <p key={p} className="stop-point">
                    {p}
                  </p>
                ))}
              </article>
            </li>
          ))}
        </ol>
      </Voyage>
    </section>
  );
}

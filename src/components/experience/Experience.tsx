import { experience, experienceKinds } from "@/data/experience";

export function Experience() {
  const groups = experienceKinds
    .map((kind) => ({ kind, entries: experience.filter((e) => e.kind === kind) }))
    .filter((g) => g.entries.length > 0);
  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <h2 id="experience-title" data-reveal>
        Experience <em>&amp;</em> achievements
      </h2>
      <div className="record">
        {groups.map(({ kind, entries }) => (
          <section key={kind} className="record-group" aria-label={kind}>
            <h3>{kind}</h3>
            <ul>
              {entries.map((e) => (
                <li key={e.title} data-reveal>
                  <div>
                    <h4>{e.title}</h4>
                    <p className="record-org">{e.organisation}</p>
                    {e.points?.map((p) => (
                      <p key={p} className="record-point">
                        {p}
                      </p>
                    ))}
                  </div>
                  {e.period && <p className="record-period">{e.period}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

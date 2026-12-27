import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CoverArt } from "@/components/projects/CoverArt";
import { MeasureChart } from "@/components/projects/MeasureChart";
import { StackExplorer } from "@/components/projects/StackExplorer";
import { InkLink } from "@/components/transitions/InkLink";
import { RevealObserver } from "@/components/transitions/Reveal";
import { getProject, nextProject, projects } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  const title = `${project.title}, ${project.subtitle.toLowerCase()}`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}/` },
    openGraph: { title, description: project.summary, url: `/projects/${project.slug}/`, images: ["/og.png"] },
  };
}

export default async function CaseStudy({ params }: Props) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const next = nextProject(project.slug);

  return (
    <main className="page case" id="main">
      <header className="case-hero">
        <div className="case-heading">
          <h1>{project.title}</h1>
          <p className="case-subtitle">{project.subtitle}</p>
          <dl>
            <div>
              <dt>Context</dt>
              <dd>{project.context}</dd>
            </div>
            <div>
              <dt>My part</dt>
              <dd>{project.role}</dd>
            </div>
          </dl>
          <div className="case-links">
            <a className="button" href={project.repository} target="_blank" rel="noreferrer">
              View repository
            </a>
            {project.demo && (
              <a className="textlink" href={project.demo} target="_blank" rel="noreferrer">
                {project.demoLabel ?? "Live demo"}
              </a>
            )}
          </div>
        </div>
        <div className="case-art" data-slug={project.slug}>
          <CoverArt slug={project.slug} width={1200} height={1400} />
        </div>
      </header>

      <section className="case-overview" aria-label="Overview">
        <p data-reveal>{project.overview}</p>
      </section>

      <section className="case-pair">
        <div data-reveal>
          <h2>The problem</h2>
          <p>{project.problem}</p>
        </div>
        <div data-reveal>
          <h2>The approach</h2>
          <p>{project.solution}</p>
        </div>
      </section>

      <section className="case-stack" aria-labelledby="stack-title">
        <h2 id="stack-title">How it fits together</h2>
        <p className="case-hint">Choose a technology to see where it works, or a stage to see what it is made of.</p>
        <StackExplorer project={project} />
      </section>

      <section className="case-features" aria-labelledby="features-title">
        <h2 id="features-title">Key features</h2>
        <ul>
          {project.features.map((f) => (
            <li key={f.title} data-reveal>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {project.figures.length > 0 && (
        <section className="case-figures" aria-label="Images">
          {project.figures.map((f) => (
            <figure key={f.src} data-reveal data-full={f.full || undefined} data-phone={f.width / f.height < 0.7 || undefined}>
              <Image src={f.src} alt={f.alt} width={f.width} height={f.height} loading="lazy" />
              <figcaption>{f.caption}</figcaption>
            </figure>
          ))}
        </section>
      )}

      {project.measures && <MeasureChart measures={project.measures} />}

      <section className="case-pair">
        {project.challenges.map((c) => (
          <div key={c.title} data-reveal>
            <h2>{c.title}</h2>
            <p>{c.body}</p>
          </div>
        ))}
      </section>

      <section className="case-close">
        <div data-reveal>
          <h2>Implementation</h2>
          <ul>
            {project.implementation.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div data-reveal>
          <h2>Where it stands</h2>
          <ul>
            {project.outcomes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <nav className="case-next" aria-label="Next project">
        <InkLink href={`/projects/${next.slug}/`} data-cursor="Open">
          <span>Next</span>
          {next.title}
        </InkLink>
      </nav>
      <RevealObserver watch={project.slug} />
    </main>
  );
}

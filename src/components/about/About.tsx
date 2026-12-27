import Image from "next/image";

export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <figure className="about-portrait" data-reveal="image">
        <Image
          src="/images/ink-portrait.webp"
          width={900}
          height={1125}
          alt="Abstract ink silhouette of a head in profile, dissolving into water."
        />
      </figure>
      <div className="about-body">
        <h2 id="about-title" className="about-lede" data-reveal>
          I turn curiosity into code, and ideas into things that <em>work.</em>
        </h2>
        <div className="about-columns">
          <div data-reveal>
            <h3>How I work</h3>
            <p>
              I believe in learning by building, experimenting beyond the familiar, and creating technology that makes a
              difference. Most of what I know started as something I wanted to make.
            </p>
          </div>
          <div data-reveal>
            <h3>What I build</h3>
            <p>
              Complete applications across frontend and backend. Lately I have been going deeper into artificial
              intelligence: deep learning, computer vision, and systems that can explain themselves.
            </p>
          </div>
          <div data-reveal>
            <h3>What keeps me curious</h3>
            <p>
              The place where technology and creativity overlap. This site is one of those experiments: the ink is a real
              fluid simulation, and it reads your hand.
            </p>
          </div>
        </div>
        <p className="about-now" data-reveal>
          Based in Bengaluru, studying Computer Science at AITM under Visvesvaraya Technological University, class of 2027.
        </p>
      </div>
    </section>
  );
}

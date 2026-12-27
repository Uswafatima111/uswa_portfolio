import { InkBust } from "./InkBust";

export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <InkBust />
      <div className="about-body">
        <h2 id="about-title" className="about-lede" data-reveal>
          I turn curiosity into code, and ideas into things that <em>work.</em>
        </h2>
        <div className="about-columns">
          <div data-reveal>
            <h3>How I work</h3>
            <p>
              I start with “what if?” and open the editor before I have the answer. I build it, break it, laugh, and build it better. If I have never tried it before, that is usually the reason I pick it.
            </p>
          </div>
          <div data-reveal>
            <h3>What I build</h3>
            <p>
              Whole apps, from the button you press to the brain behind it. I have loved building with AI from the start,
              and I still grin when something I made answers back. If it can think, play or surprise you, I want in.
            </p>
          </div>
          <div data-reveal>
            <h3>What keeps me curious</h3>
            <p>
              The moment a wild idea suddenly works. I like technology with a bit of magic in it, like the ink on this page. It is a real fluid simulation, so go on, give it a stir.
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

import { Magnetic } from "@/components/transitions/Magnetic";
import { profile } from "@/data/social";
import { PuzzleName } from "./PuzzleName";

export function Hero() {
  return (
    <section id="home" className="hero" aria-labelledby="hero-title">
      <h1 id="hero-title" className="hero-title">
        <span className="hero-of rise">Portfolio of</span>{" "}
        <PuzzleName lines={["Uswa", "Fatima."]} />
      </h1>
      <div className="hero-foot rise">
        <p className="hero-roles">
          {profile.roles[0]} <em>&amp;</em> {profile.roles[1]}
        </p>
        <p className="hero-intro">{profile.intro}</p>
        <div className="hero-actions">
          <Magnetic>
            <a className="button" href="#works">
              Explore projects
            </a>
          </Magnetic>
          <a className="textlink" href="#contact">
            Contact
          </a>
        </div>
      </div>
    </section>
  );
}

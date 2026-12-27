import { About } from "@/components/about/About";
import { Contact } from "@/components/contact/Contact";
import { Experience } from "@/components/experience/Experience";
import { Hero } from "@/components/hero/Hero";
import { Prelude } from "@/components/hero/Prelude";
import { Playground } from "@/components/playground/Playground";
import { SelectedWorks } from "@/components/projects/SelectedWorks";
import { Skills } from "@/components/skills/Skills";
import { Resume } from "@/components/resume/Resume";
import { RevealObserver } from "@/components/transitions/Reveal";

export default function Home() {
  return (
    <>
      <Prelude />
      <main className="page" id="main">
        <Hero />
        <About />
        <SelectedWorks />
        <Playground />
        <Skills />
        <Experience />
        <Resume />
        <Contact />
        <RevealObserver />
      </main>
    </>
  );
}

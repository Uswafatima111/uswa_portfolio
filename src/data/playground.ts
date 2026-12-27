import type { PlaygroundProject } from "@/types/content";

/** Add an entry here and it appears in The Playground. Nothing else needs to change. */
export const playground: PlaygroundProject[] = [
  {
    id: "muse-studio",
    name: "Muse Studio",
    description: "A creative workspace that brings conversational image generation into one interface, with history kept in the browser.",
    category: "Creative tool",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    visual: "muse",
    repository: "https://github.com/Uswafatima111/muse-studio",
  },
  {
    id: "brew-cup-cafe",
    name: "Brew Cup Cafe",
    description: "A capstone concept for a coffee shop you can explore in 3D, planned around React and Three.js.",
    category: "Interactive website",
    stack: ["React", "Three.js"],
    status: "Early stage",
    visual: "brew",
    repository: "https://github.com/Uswafatima111/BrewCupCafe",
  },
  {
    id: "ink",
    name: "Living Ink",
    description: "The liquid following your cursor. One fluid simulation drives the ink, the inverted type and every page transition on this site.",
    category: "Experiment",
    stack: ["TypeScript", "WebGL", "GLSL"],
    visual: "ink",
    repository: "https://github.com/Uswafatima111/uswa_portfolio",
  },
];

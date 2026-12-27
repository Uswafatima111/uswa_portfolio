import type { PlaygroundProject } from "@/types/content";

/** Add an entry here and it appears in The Playground. Nothing else needs to change. */
export const playground: PlaygroundProject[] = [
  {
    id: "muse-studio",
    name: "Muse Studio",
    description: "A creative workspace for making images by conversation, with history kept in the browser.",
    category: "Creative tool",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    colour: "#f3bb3f",
    visual: "muse",
    repository: "https://github.com/Uswafatima111/muse-studio",
    demo: "https://muse-studio-ecru.vercel.app",
  },
  {
    id: "brew-cup-cafe",
    name: "Brew Cup Cafe",
    description: "A capstone concept for a coffee shop you can explore in 3D, planned around React and Three.js.",
    category: "Interactive website",
    stack: ["React", "Three.js"],
    status: "Early stage",
    colour: "#f0784f",
    visual: "brew",
    repository: "https://github.com/Uswafatima111/BrewCupCafe",
  },
  {
    id: "ink",
    name: "Living Ink",
    description: "The liquid following your cursor. One fluid simulation drives the ink, the inverted type and every page transition on this site.",
    category: "Experiment",
    stack: ["TypeScript", "WebGL", "GLSL"],
    colour: "#eeaaa6",
    visual: "ink",
    repository: "https://github.com/Uswafatima111/uswa_portfolio",
  },
  {
    id: "ather-ai",
    name: "Ather AI",
    description: "Play notes by raising your fingers to a webcam, then ask a music tutor that answers from its own knowledge base.",
    category: "Music and gesture",
    stack: ["Python", "Flask", "MediaPipe", "scikit-learn", "Ollama"],
    colour: "#8fb2ee",
    visual: "ather",
    repository: "https://github.com/Uswafatima111/Ather-AI",
  },
];

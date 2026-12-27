export type ProjectSlug = "pulmolens" | "maris" | "amma";

export interface StackItem {
  name: string;
  /** What this technology does in this project. */
  role: string;
  /** Ids of the architecture nodes it is responsible for. */
  nodes: string[];
}

export interface ArchitectureNode {
  id: string;
  label: string;
  detail: string;
}

export interface Figure {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  /** Spans both columns of the figure grid. */
  full?: boolean;
}

export interface Measure {
  label: string;
  value: number;
  low: number;
  high: number;
}

export interface Project {
  slug: ProjectSlug;
  title: string;
  subtitle: string;
  summary: string;
  context: string;
  role: string;
  overview: string;
  problem: string;
  solution: string;
  stack: StackItem[];
  architecture: ArchitectureNode[];
  architectureNote?: string;
  features: { title: string; body: string }[];
  figures: Figure[];
  challenges: { title: string; body: string }[];
  implementation: string[];
  outcomes: string[];
  measures?: { title: string; note: string; rows: Measure[] };
  repository: string;
  /** Leave out until a working deployment exists. The link only renders when set. */
  demo?: string;
  /** Set when the deployment is something other than the full app. */
  demoLabel?: string;
}

export interface PlaygroundProject {
  id: string;
  name: string;
  description: string;
  category: string;
  stack: string[];
  /** Shown as a stamp when the work is not finished. */
  status?: string;
  /** Neon line around the card, the one place colour is allowed. */
  colour: string;
  visual: "muse" | "brew" | "ink" | "ather";
  repository: string;
  demo?: string;
}

export type SkillCategory =
  | "Frontend Development"
  | "Backend Development"
  | "Full-Stack Development"
  | "Applied AI"
  | "Machine Learning"
  | "Computer Vision"
  | "Deep Learning"
  | "Databases"
  | "Programming Languages"
  | "Developer Tools";

export interface Skill {
  name: string;
  categories: SkillCategory[];
  /** Ids of featured or playground projects that use it. */
  projects: string[];
}

export type ExperienceKind =
  | "Professional experience"
  | "Education"
  | "Research"
  | "Publications";

export interface ExperienceEntry {
  kind: ExperienceKind;
  title: string;
  organisation: string;
  period?: string;
  points?: string[];
}

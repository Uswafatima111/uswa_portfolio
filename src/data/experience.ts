import type { ExperienceEntry, ExperienceKind } from "@/types/content";

export const experienceKinds: ExperienceKind[] = [
  "Professional experience",
  "Research",
  "Publications",
  "Education",
];

/** Kinds without an entry are not shown. Publications will appear once there is one to list. */
export const experience: ExperienceEntry[] = [
  {
    kind: "Professional experience",
    title: "Web Development Intern, Team Lead",
    organisation: "MR Tech Solutions",
    period: "Jul to Aug 2026",
    points: ["Developed responsive interfaces and reusable components with React, Next.js, TypeScript and Tailwind CSS."],
  },
  {
    kind: "Professional experience",
    title: "Frontend Development Intern",
    organisation: "1Stop.ai",
    period: "Sep to Nov 2025",
    points: ["Built and improved web interfaces through hands-on projects in HTML, CSS and JavaScript."],
  },
  {
    kind: "Research",
    title: "AMMA: Maternal Health Management and Risk Classification System using Rule-based AI Decision Trees for ASHA Workers",
    organisation: "International Journal of Engineering, Science, Technology and Management, Volume 1, Issue 02, from page 42",
    period: "Apr to Jun 2026",
    points: [
      "Third author, with Aysha Tahoor, Munazza Husna and Sayed Nooreain Peerzade.",
      "Presents the design and working prototype: an explainable risk engine, kept apart from a retrieval-grounded assistant. The rules have not been clinically validated.",
    ],
  },
  {
    kind: "Research",
    title: "Multi-label chest X-ray classification",
    organisation: "PulmoLens, independent project",
    period: "2026",
    points: ["Fine-tuned DenseNet121 on NIH ChestX-ray14, with patient-level splits and a held-out test set."],
  },
  {
    kind: "Education",
    title: "B.E. in Computer Science",
    organisation: "Anjuman Institute of Technology and Management, Visvesvaraya Technological University",
    period: "2023 to 2027",
  },
];

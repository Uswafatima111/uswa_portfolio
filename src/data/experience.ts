import type { ExperienceEntry, ExperienceKind } from "@/types/content";

export const experienceKinds: ExperienceKind[] = [
  "Professional experience",
  "Leadership",
  "Research",
  "Publications",
  "Awards",
  "Certifications",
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
    kind: "Leadership",
    title: "Led a three-person development team",
    organisation: "MR Mall, at MR Tech Solutions",
    period: "2026",
    points: ["Coordinated frontend development and implementation."],
  },
  {
    kind: "Research",
    title: "Multi-label chest X-ray classification",
    organisation: "PulmoLens, independent project",
    period: "2026",
    points: ["Fine-tuned DenseNet121 on NIH ChestX-ray14, with patient-level splits and a held-out test set."],
  },
  { kind: "Awards", title: "Finalist, Smart India Hackathon 2026", organisation: "MARIS, with Team Latte Logic", period: "2026" },
  { kind: "Certifications", title: "Green Skills and Applied AI for Climate Action", organisation: "1M1B" },
  { kind: "Certifications", title: "Cybersecurity Internship Certificate", organisation: "Acmegrade" },
  {
    kind: "Education",
    title: "B.E. in Computer Science",
    organisation: "Anjuman Institute of Technology and Management, Visvesvaraya Technological University",
    period: "2023 to 2027",
  },
];

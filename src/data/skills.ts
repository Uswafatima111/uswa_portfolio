import type { Skill, SkillCategory } from "@/types/content";

export const skillCategories: SkillCategory[] = [
  "Frontend Development",
  "Backend Development",
  "Full-Stack Development",
  "Applied AI",
  "Machine Learning",
  "Computer Vision",
  "Deep Learning",
  "Databases",
  "Programming Languages",
  "Developer Tools",
];

/** Taken from Uswa's resume, GitHub profile and repositories. Only skills that a project on this site uses. */
export const skills: Skill[] = [
  { name: "Python", categories: ["Programming Languages", "Backend Development", "Machine Learning"], projects: ["pulmolens", "maris", "ather-ai"] },
  { name: "Next.js", categories: ["Frontend Development", "Full-Stack Development"], projects: ["pulmolens", "muse-studio"] },
  { name: "PyTorch", categories: ["Deep Learning", "Machine Learning", "Applied AI"], projects: ["pulmolens", "maris"] },
  { name: "TypeScript", categories: ["Programming Languages", "Frontend Development", "Full-Stack Development"], projects: ["pulmolens", "muse-studio", "ink"] },
  { name: "Firebase", categories: ["Databases", "Backend Development", "Full-Stack Development"], projects: ["amma"] },
  { name: "Grad-CAM", categories: ["Computer Vision", "Deep Learning", "Applied AI"], projects: ["pulmolens"] },
  { name: "React", categories: ["Frontend Development", "Full-Stack Development"], projects: ["pulmolens", "muse-studio"] },
  { name: "FastAPI", categories: ["Backend Development", "Applied AI"], projects: ["pulmolens"] },
  { name: "Flutter", categories: ["Frontend Development", "Full-Stack Development"], projects: ["amma"] },
  { name: "OpenCV", categories: ["Computer Vision"], projects: ["maris"] },
  { name: "Tailwind CSS", categories: ["Frontend Development"], projects: ["pulmolens", "muse-studio"] },
  { name: "NumPy", categories: ["Machine Learning"], projects: ["pulmolens", "maris"] },
  { name: "JavaScript", categories: ["Programming Languages", "Frontend Development"], projects: ["maris", "ather-ai"] },
  { name: "Flask", categories: ["Backend Development", "Applied AI"], projects: ["maris", "ather-ai"] },
  { name: "WebGL", categories: ["Frontend Development"], projects: ["ink"] },
  { name: "REST APIs", categories: ["Backend Development"], projects: ["pulmolens", "maris"] },
  { name: "HTML", categories: ["Frontend Development"], projects: ["maris", "ather-ai"] },
  { name: "CSS", categories: ["Frontend Development"], projects: ["maris", "ather-ai"] },
  { name: "Vercel", categories: ["Developer Tools"], projects: ["pulmolens", "maris", "muse-studio"] },
];

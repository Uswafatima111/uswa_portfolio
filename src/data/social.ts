export const profile = {
  name: "Uswa Fatima",
  roles: ["Full-Stack Developer", "Applied AI Engineer"],
  email: "fatimauswa622@gmail.com",
  github: "https://github.com/Uswafatima111",
  linkedin: "https://www.linkedin.com/in/uswa-fatima-68568a2b9/",
  /** Path under /public, for example "/uswa-fatima-resume.pdf". The link renders only when set. */
  resume: null as string | null,
  intro:
    "I teach machines to think, then spend my evenings asking them why they thought that. The AI brings the confidence. I bring the bug fixes, the buttons and the snacks.",
};

/** Public address of the site. Set NEXT_PUBLIC_SITE_URL once it is deployed. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

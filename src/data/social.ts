export const profile = {
  name: "Uswa Fatima",
  roles: ["Full-Stack Developer", "Applied AI Engineer"],
  email: "fatimauswa622@gmail.com",
  github: "https://github.com/Uswafatima111",
  linkedin: "https://www.linkedin.com/in/uswa-fatima-68568a2b9/",
  /** Path under /public, for example "/uswa-fatima-resume.pdf". The link renders only when set. */
  resume: "/uswa-fatima-resume.pdf" as string | null,
  intro:
    "I teach machines to think, then spend my evenings asking them why they thought that. The AI brings the confidence. I bring the bug fixes, the buttons and the snacks.",
};

/** What the file is called once a visitor has saved it. */
export const RESUME_NAME = "Uswa-Fatima-Resume.pdf";

/**
 * Public address of the site. NEXT_PUBLIC_SITE_URL wins when set; otherwise Vercel
 * supplies the production domain at build time, without the "https://".
 */
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelDomain ? `https://${vercelDomain}` : "http://localhost:3000");

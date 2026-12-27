export const profile = {
  name: "Uswa Fatima",
  roles: ["Full-Stack Developer", "Applied AI Engineer"],
  location: "Bengaluru, India",
  email: "uswafatima077@gmail.com",
  github: "https://github.com/Uswafatima111",
  linkedin: "https://www.linkedin.com/in/uswa-fatima-68568a2b9/",
  /** Path under /public, for example "/uswa-fatima-resume.pdf". The link renders only when set. */
  resume: null as string | null,
  intro:
    "I build complete applications, from the interface to the model behind it, and I like the point where careful engineering starts to feel like design.",
};

/** Public address of the site. Set NEXT_PUBLIC_SITE_URL once it is deployed. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

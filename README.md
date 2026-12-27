# Uswa Fatima, portfolio

An immersive, strictly monochrome portfolio in black ink on ivory. Black ink follows the visitor's hand through the page, and type turns white exactly where the ink covers it.

**USWA FATIMA** (UF), Full-Stack Developer & Applied AI Engineer

## What is inside

- **Ink prelude.** A water droplet becomes a black liquid orb, UF rises through it, and the ink takes the screen and drains to reveal the site. It lasts about two seconds, can be skipped, and plays once per session.
- **Name in dots.** Tens of thousands of tiny dots gather into USWA FATIMA, part around the pointer and drift back.
- **Living silhouette.** The portrait flows in as ink, swells into a 3D figure and keeps swaying gently.
- **Living ink.** A real-time GPU fluid simulation driven by mouse or touch.
- **Text inversion.** The ink is the mask, so inversion follows its exact edge.
- **Selected Works.** A 3D shelf of books you can drag, step through and open.
- **The Playground.** Smaller projects as blocks you can throw and turn over.
- **Case studies.** One page per project, with an interactive map from technology to architecture.
- **Experience.** A river of ink you sail down in a paper boat; each stop comes ashore as you reach it.
- **Resume switch.** Slide it over and the resume prints out of a slot and downloads.
- **Skills.** Choose a skill to see which projects use it. No invented percentages.
- **Smooth on slower devices.** The site measures its own frame rate (`src/lib/pace.ts`) and lowers the effects' resolution step by step when frames stay slow.
- **Fallbacks.** The content works without WebGL, without JavaScript, and with reduced motion.

## Technology

Next.js (static export), React, TypeScript, Tailwind CSS, Three.js with React Three Fiber, GSAP, and WebGL2 with GLSL.

Three things from the original plan were left out on purpose. `@react-three/drei` and Framer Motion were not needed, so visitors do not download them. The ink and prelude use WebGL directly instead of Three.js, so Three.js loads only when the 3D shelf is near.

Everything is free. There are no API keys, paid services or external requests at runtime. Bodoni Moda and Instrument Sans are self-hosted under the SIL Open Font License. GSAP uses its own no-charge licence.

## Run it

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # static site in out/
```

The Network address that `npm run dev` prints also works, for opening the site on a phone. If your network changes, restart the command.

`npm start` does not apply, because the build is static. To preview `out/`, use any static file server.

## Update the content

Everything lives in `src/data`:

| File | Holds |
| --- | --- |
| `social.ts` | Email, links, intro, resume path |
| `projects.ts` | Featured projects and their case studies |
| `playground.ts` | Playground blocks. Add an entry and it appears |
| `skills.ts` | Skills, their areas and the projects that use them |
| `experience.ts` | Experience, research, education |

Optional fields such as `demo` and `resume` add their link only when they have a value, so there are no dead buttons. Please only add facts that can be verified.

### Still to come from Uswa

- [ ] Live demo links for the PulmoLens website, AMMA and Ather AI
- [ ] Larger AMMA screenshots, straight from the phone: the current ones are only about 250 pixels wide
- [ ] A link to the published AMMA paper, if the journal has it online

## How the ink works

`src/three/simulations/inkEngine.ts` solves a small 2D fluid on the GPU: advection, vorticity, pressure projection, pigment, and a separate wave field for ripples. There is one simulation for the whole site.

The result is drawn to a single fixed canvas with `mix-blend-mode: difference`. Where there is no ink the canvas is black, which changes nothing. Where there is ink it is ivory, which turns ivory paper black and black type ivory. The browser composites it over the live page, so it cannot drift out of step with scrolling or resizing. In the dark contact section the same rule makes the ink read as light.

It protects performance by stopping its loop when the ink has settled, pausing in hidden tabs, starting at a lower resolution on touch devices, and stepping down in quality if frames stay slow.

## Deploy for free

The build is a folder of static files.

- **Vercel Hobby.** Import the repository and keep the defaults. The plan is free and for personal, non-commercial use. Every push to `main` then updates the live site.
- **Cloudflare Pages or Netlify.** Build command `npm run build`, output directory `out`.

The sitemap and share previews need the final address. Vercel supplies it during the build. On another host, set `NEXT_PUBLIC_SITE_URL`, such as `https://example.com`.

## Structure

```
src/
  app/          routes, metadata, global styles
  components/   one folder per section, plus ink, cursor, transitions
  data/         all content
  lib/          ink handle, WebGL helpers, cover art
  three/        simulations, scenes, shaders
  types/        content types
```

## Credits

The chest X-ray comes from the public NIH ChestX-ray14 dataset, by way of the PulmoLens repository. MARIS was built by Team Latte Logic for Smart India Hackathon 2026. AMMA is a team project.

## Cover art

The ink art on the three books is generated by `scripts/cover-art.html`. Open it in a browser, save the images, and put them in `public/images`.

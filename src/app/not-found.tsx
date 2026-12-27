import type { Metadata } from "next";
import { InkLink } from "@/components/transitions/InkLink";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="page lost" id="main">
      <h1>
        This page has <em>dissolved.</em>
      </h1>
      <p>The address may have changed, or the page never existed.</p>
      <InkLink className="button" href="/">
        Return to the homepage
      </InkLink>
    </main>
  );
}

import type { ReactNode } from "react";
import { InkLayer } from "@/components/ink/InkLayer";
import { bodoni, instrument } from "./fonts";
import "./globals.css";
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bodoni.variable} ${instrument.variable}`}>
      <body>{children}<InkLayer /></body>
    </html>
  );
}

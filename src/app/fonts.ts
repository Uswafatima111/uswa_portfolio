import localFont from "next/font/local";

export const bodoni = localFont({
  src: [
    { path: "../fonts/bodoni-moda.woff2", style: "normal", weight: "400 900" },
    { path: "../fonts/bodoni-moda-italic.woff2", style: "italic", weight: "400 900" },
  ],
  variable: "--font-bodoni",
  display: "swap",
});

export const instrument = localFont({
  src: "../fonts/instrument-sans.woff2",
  weight: "400 700",
  variable: "--font-instrument",
  display: "swap",
});

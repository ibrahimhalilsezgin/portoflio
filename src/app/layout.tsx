import type { Metadata } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "@fontsource-variable/manrope";
import "./globals.css";

const url = "https://ibrahimhalilsezgin.com";
const name = "İbrahim Halil Sezgin";
export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: name, template: "%s | " + name },
  authors: [{ name, url }],
  creator: name,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>
        {children}
        {process.env.VERCEL && <SpeedInsights />}
      </body>
    </html>
  );
}

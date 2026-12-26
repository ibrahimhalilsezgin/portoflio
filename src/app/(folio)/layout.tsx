import Link from "next/link";
import { PortfolioHeader } from "../PortfolioHeader";
import { getProfile } from "@/lib/portfolio-db";
import "@fontsource/newsreader/latin-400.css";
import "@fontsource/newsreader/latin-ext-400.css";
import "../portfolio.css";
import "./details.css";

export const revalidate = 3600;

export default async function FolioLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  return (
    <div className="portfolio portfolio-details">
      <PortfolioHeader name={profile.name} location={profile.location} />
      <main className="wrap" id="main">{children}</main>
      <footer className="wrap detail-footer">
        <Link prefetch={false} href="/">{profile.name}</Link>
        <Link prefetch={false} href="/iletisim">İletişim</Link>
      </footer>
    </div>
  );
}

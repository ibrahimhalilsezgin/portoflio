import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Navigation } from "./ClientPage";

export function PortfolioHeader({ name, location }: { name: string; location: string }) {
  return (
    <>
      <a className="skip" href="#main">İçeriğe geç</a>
      <header>
        <div className="wrap bar">
          <Link prefetch={false} className="word" href="/" aria-label={name + " ana sayfa"}>
            <svg viewBox="0 0 72 32" width="63" height="30" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 26h70M3 22h5v-5h5v5h4V10l6-9 6 9v12h4v-3h4v3h4V8l1-4 1 4v14h2a8 8 0 0 1 16 0h2V8l1-4 1 4v14h5M15 11h16m-15 4h14m23-1V9m-32 9v4m4-4v4M9 30h13m5 0h7m11 0h17" />
            </svg>
            {location}
          </Link>
          <Navigation>
            <Link prefetch={false} href="/projeler">Projeler</Link>
            <Link prefetch={false} href="/market">Market</Link>
            <Link prefetch={false} href="/deneyim">Deneyim</Link>
            <Link prefetch={false} href="/hakkimda">Hakkımda</Link>
            <Link prefetch={false} href="/blog">Blog</Link>
          </Navigation>
          <Link prefetch={false} href="/iletisim" className="contact">
            İletişim <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </header>
    </>
  );
}

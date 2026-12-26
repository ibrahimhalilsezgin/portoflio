import "@fontsource/newsreader/400.css";
import "./journal.css";
export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <main className="journal">{children}</main>;
}

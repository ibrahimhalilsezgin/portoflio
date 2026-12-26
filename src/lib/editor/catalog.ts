export const categories = [
  "Yazılım",
  "Yapay zekâ",
  "Teknoloji",
  "Güvenlik",
  "Bulut",
] as const;
export const weights = [35, 25, 20, 10, 10];
export const feeds = [
  ["GitHub", "https://github.blog/feed/", 0, true],
  ["Node.js", "https://nodejs.org/en/feed/blog.xml", 0, true],
  ["React", "https://react.dev/rss.xml", 0, true],
  ["Microsoft", "https://devblogs.microsoft.com/blog/feed/", 0, true],
  ["OpenAI", "https://openai.com/news/rss.xml", 1, true],
  ["Hugging Face", "https://huggingface.co/blog/feed.xml", 1, true],
  ["Google AI", "https://blog.google/technology/ai/rss/", 1, true],
  ["TechCrunch", "https://techcrunch.com/feed/", 2, false],
  ["Ars Technica", "https://feeds.arstechnica.com/arstechnica/index", 2, false],
  ["The Verge", "https://www.theverge.com/rss/index.xml", 2, false],
  ["The Hacker News", "https://feeds.feedburner.com/TheHackersNews", 3, false],
  ["CISA", "https://www.cisa.gov/cybersecurity-advisories/all.xml", 3, true],
  ["Cloudflare", "https://blog.cloudflare.com/rss/", 4, true],
  ["AWS", "https://aws.amazon.com/blogs/aws/feed/", 4, true],
  ["Hacker News", "https://news.ycombinator.com/rss", 0, false],
  ["DEV", "https://dev.to/feed", 0, false],
] as const;
export const slots = ["09:00", "18:00"];
export const week = 7 * 86400000;
export function slugify(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 90)
    .replace(/^-|-$/g, "");
}
export function istanbul(date: Date) {
  const iso = new Date(date.getTime() + 10800000).toISOString();
  return {
    day: iso.slice(0, 10),
    clock: iso.slice(11, 16),
    sunday: new Date(iso).getUTCDay() === 0,
  };
}

import { cache } from "react";
import dbConnect, { hasDatabase } from "@/lib/db";
import Profile from "@/models/Profile";
import Experience from "@/models/Experience";
import { defaults, jobs } from "./portfolio-data";

export const getProfile = cache(async () => {
  try {
    if (hasDatabase()) {
      await dbConnect();
      const person = await Profile.findOne().lean();
      if (person) {
        const profile = { ...defaults, ...person };
        return {
          name: profile.name.replace(/^Ibrahim/, "İbrahim"),
          title: profile.title.replace("Full-Stack", "Full Stack"),
          location: profile.location.replace("Istanbul, Turkey", "İstanbul, Türkiye"),
          email: profile.email,
          githubUrl: profile.githubUrl,
          linkedinUrl: profile.linkedinUrl,
          githubUsername: profile.githubUsername,
          bio: /^Building (end-to-end|modern)/.test(profile.bio) ? defaults.bio : profile.bio,
          about: profile.about.startsWith("I specialize in building") ? defaults.about : profile.about,
        };
      }
    }
  } catch {
    console.warn("Portföy için yerel profil kullanılıyor.");
  }
  return defaults;
});

export async function getExperience(): Promise<typeof jobs> {
  try {
    if (!hasDatabase()) return jobs;
    await dbConnect();
    const rows = await Experience.find().sort({ order: 1, createdAt: -1 }).lean();
    if (rows.length === 0) return jobs;
    const unique = new Map<string, (typeof jobs)[number]>();
    for (const row of rows) {
      const company = row.company === "Self-employed" ? "Serbest çalışma" : row.company;
      const year = row.year.trim().replace(/^(\d{4}) - \1$/, "$1").replace("Present", "Günümüz").replace(/ +-[ ]+/g, " – ");
      const fallback = jobs.find((job) => job.company === company);
      const translate = fallback && /^(Building web applications|During my internship|Web development projects)/.test(row.description);
      const job = { company, year, role: translate ? fallback.role : row.role, description: translate ? fallback.description : row.description };
      const key = [company, year, job.role].join("|");
      if (!unique.has(key)) unique.set(key, job);
    }
    return [...unique.values()];
  } catch {
    console.warn("Portföy için yerel deneyim kayıtları kullanılıyor.");
    return jobs;
  }
}

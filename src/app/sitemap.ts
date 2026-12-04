import type { MetadataRoute } from "next";
import { getArticles, getConferences, getProfile, getPublications } from "@/lib/db";
import { SITE_URL } from "@/lib/utils";
import { localePath } from "@/i18n/config";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/a-propos", "/publications", "/articles", "/conferences", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, conferences, publications, profile] = await Promise.all([getArticles(), getConferences(), getPublications(), getProfile()]);
  // Images déclarées à Google Images (les « & » casseraient le XML : on les écarte).
  const imgs = (...urls: (string | undefined)[]) => {
    const images = [...new Set(urls.filter((u): u is string => Boolean(u) && u!.startsWith("https://") && !u!.includes("&")))];
    return images.length ? { images } : {};
  };
  const entry = (path: string, extra: Partial<MetadataRoute.Sitemap[number]> = {}) => ({
    url: `${SITE_URL}${localePath("fr", path)}`,
    alternates: { languages: { fr: `${SITE_URL}${localePath("fr", path)}`, en: `${SITE_URL}${localePath("en", path)}` } },
    ...extra,
  });
  return [
    ...PAGES.map((p) => entry(p, { changeFrequency: "weekly", priority: p === "/" ? 1 : 0.8, ...(p === "/" || p === "/a-propos" ? imgs(profile.photo) : {}) })),
    ...articles.map((a) => entry(`/articles/${a.slug}`, { lastModified: a.updatedAt, priority: 0.7, ...imgs(a.cover) })),
    ...publications.map((p) => entry(`/publications/${p.id}`, { priority: 0.7 })),
    ...conferences.map((c) => entry(`/conferences/${c.id}`, { priority: 0.6, ...imgs(c.image, ...(c.i18n?.fr?.photos ?? []).map((x) => x.url)) })),
  ];
}

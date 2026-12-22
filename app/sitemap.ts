import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/blog-data";
const publicOrigin = "https://www.digitalrajen.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/services", "/blog", "/contact"].map((path) => ({
    url: `${publicOrigin}${path}`,
    changeFrequency: path === "/blog" ? "weekly" as const : "monthly" as const,
    priority: path === "" ? 1 : path === "/services" ? 0.9 : 0.7,
  }));

  return [
    ...pages,
    ...blogPosts.map((post) => ({
      url: `${publicOrigin}/blog/${post.slug}`,
      lastModified: new Date(post.modifiedDate ?? post.date),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

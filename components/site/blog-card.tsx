import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/lib/blog-data";
import { RouteLink } from "./route-link";

export type BlogPreview = Pick<BlogPost, "slug" | "title" | "excerpt" | "category" | "readingTime">;

export function BlogCard({ post, index = 0 }: { post: BlogPreview; index?: number }) {
  return <article className="blog-card"><RouteLink href={`/blog/${post.slug}`} className={`blog-visual blog-visual-${(index % 3) + 1}`} aria-label={`Read ${post.title}`}><span>{String(index + 1).padStart(2, "0")}</span><div aria-hidden="true" /></RouteLink><div className="blog-card-body"><p className="blog-meta"><span>{post.category}</span>{post.readingTime}</p><h3><RouteLink href={`/blog/${post.slug}`}>{post.title}</RouteLink></h3><p>{post.excerpt}</p><RouteLink className="read-link" href={`/blog/${post.slug}`}>Read article <ArrowRight size={17} /></RouteLink></div></article>;
}

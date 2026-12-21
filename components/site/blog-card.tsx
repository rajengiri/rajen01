import { ArrowRight } from "lucide-react";
import Image from "next/image";
import type { BlogPost } from "@/lib/blog-data";
import { RouteLink } from "./route-link";

export type BlogPreview = Pick<BlogPost, "slug" | "title" | "excerpt" | "category" | "readingTime" | "image" | "imageAlt">;

export function BlogCard({ post, index = 0 }: { post: BlogPreview; index?: number }) {
  return <article className="blog-card"><RouteLink href={`/blog/${post.slug}`} className={`blog-visual blog-visual-${(index % 3) + 1}${post.image ? " has-cover" : ""}`} aria-label={`Read ${post.title}`}>{post.image ? <Image src={post.image} alt={post.imageAlt ?? post.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" quality={75} /> : <><span>{String(index + 1).padStart(2, "0")}</span><div aria-hidden="true" /></>}</RouteLink><div className="blog-card-body"><p className="blog-meta"><span>{post.category}</span>{post.readingTime}</p><h3><RouteLink href={`/blog/${post.slug}`}>{post.title}</RouteLink></h3><p>{post.excerpt}</p><RouteLink className="read-link" href={`/blog/${post.slug}`}>Read article <ArrowRight size={17} /></RouteLink></div></article>;
}

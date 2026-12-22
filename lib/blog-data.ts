import { digitalMarketingNepalPost } from "./digital-marketing-nepal";
import { aiMarketingPlanNepalPost } from "./ai-marketing-plan-nepal";
import { leadGenerationNepalPost } from "./lead-generation-nepal";
import { marketingAutomationNepalPost } from "./marketing-automation-nepal";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  modifiedDate?: string;
  displayDate: string;
  readingTime: string;
  author?: string;
  featured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  ctaUrl?: string;
  image?: string;
  imageAlt?: string;
  content: { heading?: string; level?: 2 | 3; paragraphs?: string[]; bullets?: string[]; numbered?: string[]; after?: string[]; table?: { headers: string[]; rows: string[][] }; links?: { href: string; label: string }[] }[];
};

export const blogPosts: BlogPost[] = [
  digitalMarketingNepalPost,
  aiMarketingPlanNepalPost,
  leadGenerationNepalPost,
  marketingAutomationNepalPost,
];

export const blogCategories = ["All", "AI Marketing", "Digital Marketing", "Lead Generation", "SEO", "Content Marketing", "Marketing Automation", "Business Growth"];

export function getPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}

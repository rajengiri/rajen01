import { digitalMarketingNepalPost } from "./digital-marketing-nepal";
import { aiMarketingPlanNepalPost } from "./ai-marketing-plan-nepal";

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
  {
    slug: "turn-website-traffic-into-qualified-leads",
    title: "Five Ways to Turn More Website Traffic into Qualified Leads",
    excerpt: "Practical conversion improvements that help the right visitors understand your value and take the next step.",
    category: "Lead Generation",
    date: "2026-10-08",
    displayDate: "October 8, 2026",
    readingTime: "6 min read",
    content: [
      { paragraphs: ["Demo article — replace or update before launch. More traffic does not automatically create more sales opportunities. A strong website makes the next step clear, useful, and easy for the right visitor."] },
      { heading: "Clarify the outcome on the first screen", paragraphs: ["Visitors should quickly understand who you help, the problem you solve, and what they can do next. Replace broad claims with specific customer outcomes and simple language."] },
      { heading: "Match the offer to buying readiness", bullets: ["Offer a consultation for high-intent visitors", "Provide a useful guide for visitors still researching", "Use service pages to answer specific decision questions", "Reduce unnecessary fields and friction", "Follow up while the enquiry is still relevant"] },
      { heading: "Measure quality, not just quantity", paragraphs: ["Track which pages and messages create conversations with good-fit prospects. A smaller number of qualified enquiries is often more valuable than a large number of weak leads."] },
    ],
  },
  {
    slug: "marketing-automation-without-losing-human-touch",
    title: "Marketing Automation Without Losing the Human Touch",
    excerpt: "How to save time, improve follow-up, and still make every customer interaction feel considered.",
    category: "Marketing Automation",
    date: "2026-10-01",
    displayDate: "October 1, 2026",
    readingTime: "5 min read",
    content: [
      { paragraphs: ["Demo article — replace or update before launch. Good automation removes delays and repetitive tasks. It should make customer communication more relevant and dependable—not more robotic."] },
      { heading: "Automate the handoffs, not the relationship", paragraphs: ["Use automation to capture information, route enquiries, schedule reminders, and prepare context. Keep people involved when empathy, negotiation, or specialist judgment is important."] },
      { heading: "Design from the customer's point of view", bullets: ["Acknowledge enquiries immediately", "Set honest expectations for the next response", "Use customer context to personalize useful information", "Make it easy to reach a real person", "Review automation performance regularly"] },
      { heading: "Keep the system simple", paragraphs: ["A small, reliable workflow is better than a complex system nobody trusts. Start with the most costly delay, test it, and expand only after the process works."] },
    ],
  },
];

export const blogCategories = ["All", "AI Marketing", "Digital Marketing", "Lead Generation", "SEO", "Content Marketing", "Marketing Automation", "Business Growth"];

export function getPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}

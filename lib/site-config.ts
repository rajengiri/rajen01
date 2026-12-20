const defaultWebsiteUrl = "https://www.digitalrajen.com";
const websiteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || defaultWebsiteUrl).replace(/\/+$/, "");

export function isConfiguredValue(value: string) {
  const trimmed = value.trim();
  return Boolean(trimmed) && !(trimmed.startsWith("[") && trimmed.endsWith("]"));
}

export const siteConfig = {
  brandName: "Digital Rajen",
  logoPath: "/digital-rajen-growth-logo.png",
  personName: "Rajen",
  professionalTitle: "AI Marketing Expert",
  description:
    "Helping small and medium businesses generate more leads, attract more customers, and grow with AI-powered digital marketing.",
  email: "rajen.digitalmkt@gmail.com",
  phone: "[YOUR PHONE]",
  websiteUrl,
  consultationUrl: "/contact#contact-form",
  externalConsultationUrl: "[YOUR CONSULTATION BOOKING URL]",
  social: {
    linkedin: "[YOUR LINKEDIN URL]",
    instagram: "[YOUR INSTAGRAM URL]",
    facebook: "[YOUR FACEBOOK URL]",
  },
  placeholders: {
    photo: "[YOUR PROFESSIONAL PHOTO]",
    biography: "[YOUR SHORT BIOGRAPHY]",
    experience: "[YOUR EXPERIENCE]",
    certifications: "[YOUR CERTIFICATIONS]",
    background: "[YOUR PROFESSIONAL BACKGROUND]",
  },
} as const;

export const navigation = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Me" },
  { href: "/services", label: "Services" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;

export const services = [
  {
    slug: "ai-marketing-strategy",
    number: "01",
    title: "AI Marketing Strategy",
    short: "Use the right AI tools to improve your marketing, save time, and discover new growth opportunities.",
    problem: "You know AI could help your business, but too many tools and conflicting recommendations make it difficult to know where to start.",
    solution: "I identify the AI tools and opportunities that fit your business, then turn them into a practical marketing plan you can use confidently.",
    includes: ["AI marketing assessment", "Practical AI tool recommendations", "Customer research", "Content workflow planning", "Marketing automation", "Productivity improvements"],
    benefits: ["Make smarter marketing decisions", "Save time on repetitive work", "Use AI with a clear business purpose"],
  },
  {
    slug: "digital-marketing-strategy",
    number: "02",
    title: "Digital Marketing Strategy",
    short: "Get a clear marketing plan tailored to your business goals, customers, and budget.",
    problem: "Your marketing feels scattered, and you are unsure which channels, messages, or activities should come first.",
    solution: "I build a clear roadmap around your goals, ideal customers, resources, and strongest opportunities for growth.",
    includes: ["Marketing audit", "Competitor analysis", "Target audience strategy", "Customer journey planning", "Channel strategy", "Campaign planning"],
    benefits: ["Know what to do next", "Connect marketing to business goals", "Use your time and budget more effectively"],
  },
  {
    slug: "lead-generation",
    number: "03",
    title: "Lead Generation",
    short: "Attract qualified prospects and create more opportunities to turn them into paying customers.",
    problem: "Your business is not attracting enough qualified prospects, or too few potential customers are taking the next step.",
    solution: "I create focused campaigns, offers, landing pages, and follow-up journeys that turn attention into genuine sales opportunities.",
    includes: ["Lead generation strategy", "Landing pages", "Lead magnets", "Conversion funnels", "Email campaigns", "Campaign optimization"],
    benefits: ["Reach better-fit prospects", "Generate more qualified leads", "Create a more reliable path to sales"],
  },
  {
    slug: "seo-visibility",
    number: "04",
    title: "SEO & Online Visibility",
    short: "Help potential customers discover your business when they’re searching online.",
    problem: "Your ideal customers cannot easily find your business online, or your website does not clearly answer what they are searching for.",
    solution: "I improve your search strategy, website content, and on-page experience around the topics that matter to your customers.",
    includes: ["SEO strategy", "Keyword research", "On-page optimization", "Content SEO", "Local SEO", "Website optimization"],
    benefits: ["Improve your online visibility", "Reach customers with stronger intent", "Build useful long-term traffic"],
  },
  {
    slug: "content-marketing",
    number: "05",
    title: "Content Marketing",
    short: "Create valuable content that builds trust, attracts customers, and supports sales.",
    problem: "Creating consistent, relevant content takes too much time and often fails to support your customer journey or sales goals.",
    solution: "I build a practical content plan around your customers’ real questions and use AI to make execution faster and more consistent.",
    includes: ["Content strategy", "Blog strategy", "AI-assisted content creation", "Social content", "Email content", "Content repurposing"],
    benefits: ["Build trust with your ideal audience", "Create content more consistently", "Support leads and sales with useful information"],
  },
  {
    slug: "marketing-automation",
    number: "06",
    title: "Marketing Automation",
    short: "Automate repetitive marketing tasks, improve follow-ups, and save valuable time.",
    problem: "Manual follow-up and repetitive tasks take too much time, create delays, and allow valuable leads to slip away.",
    solution: "I simplify your process and introduce practical automation that improves consistency without making your marketing feel impersonal.",
    includes: ["Email automation", "Lead nurturing", "CRM workflows", "AI-assisted workflows", "Process automation", "Customer follow-up systems"],
    benefits: ["Improve lead follow-up", "Save time for higher-value work", "Create a smoother customer experience"],
  },
] as const;

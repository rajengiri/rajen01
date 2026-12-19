import { ArrowUpRight } from "lucide-react";
import { isConfiguredValue, navigation, services, siteConfig } from "@/lib/site-config";
import { Logo } from "./logo";
import { RouteLink } from "./route-link";
import { AnalyticsSettingsButton } from "./analytics-consent";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-intro"><Logo inverted /><p>Helping small and medium businesses generate more leads, attract more customers, and grow with AI-powered digital marketing.</p><strong>Smarter Marketing. More Customers. Business Growth.</strong><a className="footer-cta" href={siteConfig.consultationUrl}>Book a Free Consultation Call <ArrowUpRight size={18} /></a></div>
        <div><h2>Explore</h2>{navigation.map((item) => <RouteLink key={item.href} href={item.href}>{item.label}</RouteLink>)}</div>
        <div><h2>Services</h2>{services.slice(0, 4).map((item) => <RouteLink key={item.slug} href={`/services#${item.slug}`}>{item.title}</RouteLink>)}</div>
        <div><h2>Connect</h2><a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>{isConfiguredValue(siteConfig.phone) && <a href={`tel:${siteConfig.phone}`}>{siteConfig.phone}</a>}{isConfiguredValue(siteConfig.social.linkedin) && <a href={siteConfig.social.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}</div>
      </div>
      <div className="container footer-bottom"><p>© {new Date().getFullYear()} Digital Rajen. All rights reserved.</p><div><RouteLink href="/privacy">Privacy Policy</RouteLink><RouteLink href="/terms">Terms & Conditions</RouteLink><AnalyticsSettingsButton /></div></div>
    </footer>
  );
}

import type { AnchorHTMLAttributes, ReactNode } from "react";

type RouteLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children: ReactNode;
};

/**
 * Uses native route navigation so Cloudflare/Vinext cannot trap clicks in its
 * broken RSC prefetch interceptor. Destinations remain Next.js App Router URLs
 * and keep working when JavaScript is unavailable.
 */
export function RouteLink({ href, children, ...props }: RouteLinkProps) {
  return <a href={href} {...props}>{children}</a>;
}

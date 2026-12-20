import Image from "next/image";
import { siteConfig } from "@/lib/site-config";
import { RouteLink } from "./route-link";

export function BrandImage({ className = "logo-image", priority = false, sizes = "164px" }: { className?: string; priority?: boolean; sizes?: string }) {
  return (
    <Image
      className={className}
      src={siteConfig.logoPath}
      alt="Digital Rajen Growth logo"
      width={2170}
      height={725}
      preload={priority}
      sizes={sizes}
    />
  );
}

export function Logo({ inverted = false, priority = false }: { inverted?: boolean; priority?: boolean }) {
  return (
    <RouteLink href="/" className={`logo ${inverted ? "logo-inverted" : ""}`} aria-label="Digital Rajen home">
      <BrandImage priority={priority} sizes="(max-width: 560px) 132px, 164px" />
    </RouteLink>
  );
}

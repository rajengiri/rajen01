import Image from "next/image";

type PhotoVariant = "mountain" | "office";

export function ProfessionalPhoto({ priority = false, variant = "office" }: { priority?: boolean; variant?: PhotoVariant }) {
  const isOffice = variant === "office";
  const src = "/rajen-thoughtful-office-portrait-b55da51c.png";
  const sizes = isOffice
    ? "(max-width: 560px) min(calc(100vw - 72px), 476px), 402px"
    : "(max-width: 560px) min(calc(100vw - 50px), 408px), 408px";

  return (
    <Image
      className={`professional-photo professional-photo-${variant}`}
      src={src}
      alt="Rajendra Giri working thoughtfully at his office desk"
      fill
      priority={priority}
      unoptimized
      sizes={sizes}
    />
  );
}

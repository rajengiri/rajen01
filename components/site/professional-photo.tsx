import Image from "next/image";

type PhotoVariant = "mountain" | "office";

export function ProfessionalPhoto({ priority = false, variant = "office" }: { priority?: boolean; variant?: PhotoVariant }) {
  const isOffice = variant === "office";
  const src = "/rajen-final-profile-picture.png";
  const sizes = isOffice
    ? "(max-width: 560px) min(calc(100vw - 72px), 476px), 402px"
    : "(max-width: 560px) min(calc(100vw - 50px), 408px), 408px";

  return (
    <Image
      className={`professional-photo professional-photo-${variant}`}
      src={src}
      alt="Rajendra Giri in a professional office"
      fill
      priority={priority}
      quality={90}
      sizes={sizes}
    />
  );
}

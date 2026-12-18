import Image from "next/image";

interface ABBrandImageProps {
  eager?: boolean;
  decorative?: boolean;
}

/** The supplied artwork is used on a dark ground, at its original proportions. */
export function ABBrandImage({ eager = false, decorative = false }: ABBrandImageProps) {
  return (
    <span className="brand-lockup" role={decorative ? undefined : "img"} aria-label={decorative ? undefined : "AB Web Studio"} aria-hidden={decorative ? true : undefined}>
      <Image className="brand-monogram-image" src="/brand/ab-luxury-monogram.webp" width={48} height={48} alt="" unoptimized fetchPriority="low" loading={eager ? "eager" : "lazy"} />
      <span className="brand-wordmark">AB Web Studio<small>Sydney, Australia</small></span>
    </span>
  );
}

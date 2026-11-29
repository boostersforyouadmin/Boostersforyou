import Image from "next/image";

type BrandLogoProps = {
  variant?: "lockup" | "short" | "badge";
  className?: string;
  alt?: string;
};

const marks = {
  lockup: { src: "/brand/lockup.svg", width: 804, height: 198 },
  short: { src: "/brand/lockup-short.svg", width: 317, height: 198 },
  badge: { src: "/brand/badge.svg", width: 164, height: 198 },
} as const;

export function BrandLogo({ variant = "lockup", className, alt = "" }: BrandLogoProps) {
  const mark = marks[variant];
  return <Image src={mark.src} alt={alt} width={mark.width} height={mark.height} unoptimized className={className} />;
}

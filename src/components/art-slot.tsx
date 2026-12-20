"use client";

import Image from "next/image";
import { useState } from "react";

import { ThemedArt } from "@/components/themed-art";

export function ArtSlot({
  src,
  seed,
  variant = "cover",
  alt,
  sizes,
}: {
  src: string;
  seed: string;
  variant?: string;
  alt: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="relative block h-full w-full overflow-hidden bg-[#0b0d14]">
      {failed ? (
        <ThemedArt seed={seed} variant={variant} className="h-full w-full" />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          loading="lazy"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      )}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d14]/65 via-[#0b0d14]/15 to-[#0b0d14]/30" />
    </span>
  );
}

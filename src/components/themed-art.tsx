function hue(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 33 + char.charCodeAt(0)) % 360;
  return hash;
}

export function ThemedArt({
  seed,
  variant = "cover",
  className = "",
}: {
  seed: string;
  variant?: string;
  className?: string;
}) {
  const base = hue(seed);
  const shift = hue(variant) % 50;
  const a = `hsl(${base} 55% 42%)`;
  const b = `hsl(${(base + 40 + shift) % 360} 70% 55%)`;
  const id = `${seed}-${variant}`.replace(/[^a-z0-9-]/gi, "");

  return (
    <svg viewBox="0 0 160 200" className={className} role="img" aria-label={`Themed artwork for ${seed}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="160" height="200" fill={`hsl(${base} 30% 12%)`} />
      <circle cx={40 + (shift % 50)} cy="50" r="46" fill={`url(#${id})`} opacity="0.9" />
      <path d={`M10 ${120 + (shift % 30)} L80 40 L150 ${90 + (shift % 40)} L150 200 L10 200 Z`} fill={b} opacity="0.55" />
      <path d="M20 170 H140" stroke="white" strokeOpacity="0.35" />
    </svg>
  );
}

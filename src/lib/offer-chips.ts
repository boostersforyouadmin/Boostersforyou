export function dedupeOfferChips(values: Array<string | null | undefined>, allowInstant = false) {
  const unique: string[] = [];
  for (const value of values) {
    const chip = (value ?? "").trim();
    if (!chip || chip === "—" || chip === "-") continue;
    if (!allowInstant && /^instant(\s+delivery)?$/i.test(chip)) continue;
    if (unique.some((existing) => existing.toLowerCase() === chip.toLowerCase())) continue;
    unique.push(chip);
  }
  return unique.filter((chip) => !unique.some((other) => other !== chip && other.toLowerCase().startsWith(`${chip.toLowerCase()} (`)));
}

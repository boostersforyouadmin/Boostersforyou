/** Custom coaching listings. Existing rows without these fields still resolve through coachingView(). */

export const COACHING_DESCRIPTION_MAX = 3000;
export const COACHING_MEDIA_MAX = 10;
export const COACHING_OPTION_MAX = 20;
export const COACHING_QUESTION_MAX = 12;
export const COACHING_CHIP_MAX = 16;

export const coachingDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type CoachingDay = (typeof coachingDays)[number];

export const coachingPriceTypes = ["per_session", "per_hour", "per_review", "fixed_package", "custom_quote"] as const;
export type CoachingPriceType = (typeof coachingPriceTypes)[number];

export const coachingDurationUnits = ["minutes", "hours"] as const;
export type CoachingDurationUnit = (typeof coachingDurationUnits)[number];

export const coachingStartUnits = ["minutes", "hours", "days"] as const;
export type CoachingStartUnit = (typeof coachingStartUnits)[number];

export type CoachingMedia = {
  url: string;
  kind: "photo" | "video";
  durationSec?: number;
};

export type CoachingOption = {
  id: string;
  name: string;
  description: string;
  priceType: CoachingPriceType;
  priceUsd: number;
  durationAmount?: number;
  durationUnit?: CoachingDurationUnit;
  packageSessions?: number;
  included: string[];
};

export type CoachingQuestion = {
  id: string;
  text: string;
  required: boolean;
};

export type CoachingCustomFields = {
  media?: CoachingMedia[];
  videoLink?: string;
  styles?: string[];
  languages?: string[];
  specialties?: string[];
  highlights?: string[];
  classesSpecs?: string;
  whereCoach?: string;
  options?: CoachingOption[];
  days?: string[];
  usualHours?: string;
  startWithinAmount?: number;
  startWithinUnit?: CoachingStartUnit;
  availabilityNotes?: string;
  buyersCanSuggestTime?: boolean;
  allowCustomRequest?: boolean;
  questions?: CoachingQuestion[];
};

export type CoachingListingLike = {
  id: string;
  title: string;
  description?: string;
  priceUsd: number;
  region?: string;
  language?: string;
  rank?: string;
  availability?: string;
  screenshots?: string[];
  spec?: { coachingFormat?: string; region?: string; platform?: string; realm?: string; faction?: string };
} & CoachingCustomFields;

export type CoachingOfferView = {
  custom: boolean;
  title: string;
  description: string;
  lead: string;
  media: CoachingMedia[];
  videoLink: string;
  styles: string[];
  languages: string[];
  specialties: string[];
  highlights: string[];
  classesSpecs: string;
  whereCoach: string;
  options: CoachingOption[];
  days: string[];
  usualHours: string;
  startWithinAmount: number | null;
  startWithinUnit: CoachingStartUnit;
  availabilityNotes: string;
  buyersCanSuggestTime: boolean;
  allowCustomRequest: boolean;
  questions: CoachingQuestion[];
  fromPriceUsd: number;
  priceFrom: boolean;
};

export const coachingStyleSuggestions = ["Team training", "Stream coaching", "UI & addon setup", "Live session, you play", "VOD review", "Duo queue games", "Written guide after session"];
export const coachingLanguageSuggestions = ["English", "Spanish", "French", "German", "Portuguese"];

export function priceTypeLabel(type: CoachingPriceType) {
  if (type === "per_hour") return "per hour";
  if (type === "per_review") return "per review";
  if (type === "fixed_package") return "per package";
  if (type === "custom_quote") return "custom quote";
  return "per session";
}

export function quantityLabel(type: CoachingPriceType) {
  if (type === "per_hour") return "Hours";
  if (type === "per_review") return "Reviews";
  if (type === "fixed_package") return "Packages";
  return "Sessions";
}

export function optionDurationLabel(option: CoachingOption) {
  if (option.priceType === "fixed_package" && option.packageSessions) {
    const minutes = option.durationAmount && option.durationUnit === "hours" ? option.durationAmount * 60 : option.durationAmount;
    return minutes ? `${option.packageSessions} sessions × ${minutes} min` : `${option.packageSessions} sessions`;
  }
  if (option.priceType === "per_review" && option.durationAmount) {
    const unit = option.durationUnit === "hours" ? (option.durationAmount === 1 ? "hour" : "hours") : option.durationAmount === 1 ? "minute" : "minutes";
    return `Delivered within ${option.durationAmount} ${unit}`;
  }
  if (option.durationAmount) {
    const unit = option.durationUnit === "hours" ? (option.durationAmount === 1 ? "hour" : "hours") : "min";
    return option.durationUnit === "hours" ? `${option.durationAmount} ${unit}` : `${option.durationAmount} min session`;
  }
  return "";
}

export function optionBookingLabel(option: CoachingOption) {
  const duration = optionDurationLabel(option);
  if (option.priceType === "per_review" && duration) return `${option.name} · ${duration.replace(/^Delivered within /, "within ")}`;
  if (duration) return `${option.name} · ${duration.replace(/ session$/, "")}`;
  return option.name;
}

export function optionSubtotal(option: CoachingOption, quantity: number) {
  if (option.priceType === "custom_quote") return 0;
  const qty = option.priceType === "fixed_package" ? 1 : Math.max(1, Math.floor(quantity) || 1);
  return Math.round(option.priceUsd * qty * 100) / 100;
}

export function bookableOptions(options: CoachingOption[]) {
  return options.filter((option) => option.priceType !== "custom_quote" && option.priceUsd > 0);
}

export function fromPriceUsd(options: CoachingOption[], fallback: number) {
  const prices = bookableOptions(options).map((option) => option.priceUsd);
  if (prices.length === 0) return fallback;
  return Math.min(...prices);
}

export function plainTextFromHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function safeHref(value: string) {
  const href = value.trim();
  if (/^https?:\/\//i.test(href) && href.length <= 500) return href;
  return "";
}

/** Allow bold, italic, lists, paragraphs, and http(s) links. Everything else is stripped. */
export function sanitizeCoachingHtml(input: string) {
  const raw = (input ?? "").trim();
  if (!raw) return "";
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return raw
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }
  const tokens = raw.split(/(<\/?[^>]+>)/g);
  let html = "";
  const stack: string[] = [];
  for (const token of tokens) {
    if (!token) continue;
    const open = token.match(/^<([a-z0-9]+)([^>]*)>$/i);
    const close = token.match(/^<\/([a-z0-9]+)>$/i);
    if (open) {
      const tag = open[1].toLowerCase();
      if (tag === "br") {
        html += "<br>";
        continue;
      }
      if (tag === "a") {
        const hrefMatch = open[2].match(/href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const href = safeHref(hrefMatch?.[2] || hrefMatch?.[3] || hrefMatch?.[4] || "");
        if (!href) continue;
        html += `<a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank">`;
        stack.push("a");
        continue;
      }
      const allowed = tag === "strong" || tag === "b" ? "strong" : tag === "em" || tag === "i" ? "em" : tag === "p" || tag === "ul" || tag === "ol" || tag === "li" || tag === "h3" ? tag : "";
      if (!allowed) continue;
      html += `<${allowed}>`;
      stack.push(allowed);
      continue;
    }
    if (close) {
      const tag = close[1].toLowerCase();
      const mapped = tag === "b" ? "strong" : tag === "i" ? "em" : tag;
      const index = stack.lastIndexOf(mapped);
      if (index === -1) continue;
      while (stack.length > index) {
        const current = stack.pop();
        if (current) html += `</${current}>`;
      }
      continue;
    }
    html += escapeHtml(token);
  }
  while (stack.length) {
    const current = stack.pop();
    if (current) html += `</${current}>`;
  }
  return html;
}

export function cleanMediaUrl(url: string) {
  const value = url.trim();
  if ((value.startsWith("https://") && value.length <= 500) || /^\/api\/listing-photos\/[A-Za-z0-9_-]+$/.test(value)) return value;
  return "";
}

export function cleanVideoLink(value: string | undefined) {
  const href = (value ?? "").trim();
  if (!href) return "";
  if (/^https?:\/\//i.test(href) && href.length <= 500) return href;
  return "";
}

function cleanChips(value: unknown, max = COACHING_CHIP_MAX) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const chips: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const text = item.trim().slice(0, 80);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    chips.push(text);
    if (chips.length >= max) break;
  }
  return chips;
}

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asPriceType(value: unknown): CoachingPriceType {
  return coachingPriceTypes.includes(value as CoachingPriceType) ? (value as CoachingPriceType) : "per_session";
}

function asDurationUnit(value: unknown): CoachingDurationUnit {
  return value === "hours" ? "hours" : "minutes";
}

function asStartUnit(value: unknown): CoachingStartUnit {
  return coachingStartUnits.includes(value as CoachingStartUnit) ? (value as CoachingStartUnit) : "hours";
}

export function cleanMedia(value: unknown): CoachingMedia[] {
  if (!Array.isArray(value)) return [];
  const media: CoachingMedia[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as { url?: unknown; kind?: unknown; durationSec?: unknown };
    const url = typeof row.url === "string" ? cleanMediaUrl(row.url) : "";
    if (!url) continue;
    const kind = row.kind === "video" ? "video" : "photo";
    const durationSec = typeof row.durationSec === "number" && Number.isFinite(row.durationSec) ? Math.max(0, Math.min(60, Math.round(row.durationSec))) : undefined;
    media.push(kind === "video" && durationSec ? { url, kind, durationSec } : { url, kind });
    if (media.length >= COACHING_MEDIA_MAX) break;
  }
  return media;
}

export function mediaFromScreenshots(screenshots: string[] | undefined): CoachingMedia[] {
  return (screenshots ?? []).map((url) => cleanMediaUrl(url)).filter(Boolean).map((url) => ({ url, kind: "photo" as const }));
}

export function cleanOptions(value: unknown): CoachingOption[] {
  if (!Array.isArray(value)) return [];
  const options: CoachingOption[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const name = cleanText(row.name, 80);
    if (name.length < 2) continue;
    const priceType = asPriceType(row.priceType);
    const priceUsd = typeof row.priceUsd === "number" ? row.priceUsd : Number(row.priceUsd);
    if (priceType !== "custom_quote" && (!(priceUsd > 0) || priceUsd > 100_000)) continue;
    const durationAmount = Number(row.durationAmount);
    const packageSessions = Number(row.packageSessions);
    options.push({
      id: cleanText(row.id, 80) || `opt-${options.length + 1}`,
      name,
      description: cleanText(row.description, 240),
      priceType,
      priceUsd: priceType === "custom_quote" ? 0 : Math.round(priceUsd * 100) / 100,
      durationAmount: Number.isFinite(durationAmount) && durationAmount > 0 ? Math.min(999, Math.round(durationAmount)) : undefined,
      durationUnit: asDurationUnit(row.durationUnit),
      packageSessions: Number.isFinite(packageSessions) && packageSessions > 0 ? Math.min(99, Math.round(packageSessions)) : undefined,
      included: cleanChips(row.included, 12),
    });
    if (options.length >= COACHING_OPTION_MAX) break;
  }
  return options;
}

export function cleanQuestions(value: unknown): CoachingQuestion[] {
  if (!Array.isArray(value)) return [];
  const questions: CoachingQuestion[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const text = cleanText(row.text, 160);
    if (text.length < 2) continue;
    questions.push({
      id: cleanText(row.id, 80) || `q-${questions.length + 1}`,
      text,
      required: Boolean(row.required),
    });
    if (questions.length >= COACHING_QUESTION_MAX) break;
  }
  return questions;
}

export function cleanDays(value: unknown): CoachingDay[] {
  if (!Array.isArray(value)) return [];
  return coachingDays.filter((day) => value.includes(day));
}

export function cleanCustomFields(input: CoachingCustomFields | Record<string, unknown> | undefined): CoachingCustomFields {
  const row = (input ?? {}) as Record<string, unknown>;
  const startWithinAmount = Number(row.startWithinAmount);
  return {
    media: cleanMedia(row.media),
    videoLink: cleanVideoLink(typeof row.videoLink === "string" ? row.videoLink : ""),
    styles: cleanChips(row.styles),
    languages: cleanChips(row.languages),
    specialties: cleanChips(row.specialties),
    highlights: cleanChips(row.highlights),
    classesSpecs: cleanText(row.classesSpecs, 160),
    whereCoach: cleanText(row.whereCoach, 160),
    options: cleanOptions(row.options),
    days: cleanDays(row.days),
    usualHours: cleanText(row.usualHours, 80),
    startWithinAmount: Number.isFinite(startWithinAmount) && startWithinAmount > 0 ? Math.min(999, Math.round(startWithinAmount)) : undefined,
    startWithinUnit: asStartUnit(row.startWithinUnit),
    availabilityNotes: cleanText(row.availabilityNotes, 160),
    buyersCanSuggestTime: row.buyersCanSuggestTime !== false,
    allowCustomRequest: row.allowCustomRequest !== false,
    questions: cleanQuestions(row.questions),
  };
}

function legacyOption(listing: CoachingListingLike): CoachingOption {
  return {
    id: "legacy",
    name: listing.spec?.coachingFormat?.trim() || "Coaching session",
    description: listing.description?.trim() ? plainTextFromHtml(listing.description).slice(0, 180) : "A coaching session with this coach.",
    priceType: "per_session",
    priceUsd: listing.priceUsd,
    included: [],
  };
}

function leadFromDescription(description: string) {
  const text = plainTextFromHtml(description);
  if (!text) return "Pick the option that fits your goals, or message the coach for something custom.";
  const sentence = text.split(/(?<=\.)\s/)[0] ?? text;
  return sentence.length <= 180 ? sentence : `${text.slice(0, 177).trim()}…`;
}

function daysLabel(days: string[]) {
  if (days.length === 0) return "";
  if (days.length === 7) return "Every day";
  const indexes = days.map((day) => coachingDays.indexOf(day as CoachingDay)).filter((index) => index >= 0);
  const consecutive = indexes.every((value, index) => index === 0 || value === indexes[index - 1] + 1);
  if (consecutive && days.length > 2) return `${days[0]} – ${days[days.length - 1]}`;
  return days.join(", ");
}

export function availabilitySummary(view: Pick<CoachingOfferView, "days" | "usualHours">) {
  const days = daysLabel(view.days);
  if (days && view.usualHours) return `${days}, ${view.usualHours}`;
  return days || view.usualHours;
}

export function startWithinSummary(amount: number | null, unit: CoachingStartUnit) {
  if (!amount) return "";
  const label = amount === 1 ? unit.replace(/s$/, "") : unit;
  return `Usually within ${amount} ${label}`;
}

export function isCustomCoachingListing(listing: CoachingListingLike) {
  return Boolean(listing.options && listing.options.length > 0);
}

/** Buyer and card view. Legacy listings keep their original price, language, region, and photos. */
export function coachingView(listing: CoachingListingLike): CoachingOfferView {
  const custom = isCustomCoachingListing(listing);
  const media = custom ? cleanMedia(listing.media) : mediaFromScreenshots(listing.screenshots);
  const options = custom ? cleanOptions(listing.options) : [legacyOption(listing)];
  const languages = custom ? cleanChips(listing.languages) : listing.language?.trim() ? [listing.language.trim()] : [];
  const specialties = custom ? cleanChips(listing.specialties) : listing.rank?.trim() ? [listing.rank.trim()] : [];
  const styles = custom ? cleanChips(listing.styles) : listing.spec?.coachingFormat?.trim() ? [listing.spec.coachingFormat.trim()] : [];
  const where = custom
    ? listing.whereCoach?.trim() || ""
    : [...new Set([listing.region, listing.spec?.region, listing.spec?.realm, listing.spec?.faction, listing.spec?.platform].map((item) => item?.trim()).filter(Boolean))].join(" · ");
  const description = listing.description?.trim() || "";
  const from = fromPriceUsd(options, listing.priceUsd);
  return {
    custom,
    title: listing.title,
    description,
    lead: leadFromDescription(description),
    media: media.length ? media : mediaFromScreenshots(listing.screenshots),
    videoLink: custom ? cleanVideoLink(listing.videoLink) : "",
    styles,
    languages,
    specialties,
    highlights: custom ? cleanChips(listing.highlights) : [],
    classesSpecs: custom ? listing.classesSpecs?.trim() || "" : "",
    whereCoach: where,
    options,
    days: custom ? cleanDays(listing.days) : [],
    usualHours: custom ? listing.usualHours?.trim() || "" : "",
    startWithinAmount: custom && listing.startWithinAmount ? listing.startWithinAmount : null,
    startWithinUnit: asStartUnit(listing.startWithinUnit),
    availabilityNotes: custom ? listing.availabilityNotes?.trim() || "" : listing.availability?.trim() || "",
    buyersCanSuggestTime: custom ? listing.buyersCanSuggestTime !== false : true,
    allowCustomRequest: custom ? listing.allowCustomRequest !== false : true,
    questions: custom ? cleanQuestions(listing.questions) : [],
    fromPriceUsd: from,
    priceFrom: custom && bookableOptions(options).length > 1,
  };
}

export function findCoachingOption(listing: CoachingListingLike, optionId?: string) {
  const view = coachingView(listing);
  if (optionId) return view.options.find((option) => option.id === optionId) ?? null;
  return bookableOptions(view.options)[0] ?? view.options[0] ?? null;
}

export function validateBookingAnswers(questions: CoachingQuestion[], answers: Record<string, string> | undefined) {
  const cleaned: Record<string, string> = {};
  for (const question of questions) {
    const value = (answers?.[question.id] ?? "").trim().slice(0, 500);
    if (question.required && value.length < 1) return { ok: false as const, error: `Answer: ${question.text}` };
    if (value) cleaned[question.id] = value;
  }
  return { ok: true as const, answers: cleaned };
}

export function youtubeEmbed(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v") || parsed.pathname.split("/").pop() || "";
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
  } catch {
    return "";
  }
  return "";
}

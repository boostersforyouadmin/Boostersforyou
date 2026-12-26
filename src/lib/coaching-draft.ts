import {
  coachingView,
  type CoachingCustomFields,
  type CoachingListingLike,
  type CoachingMedia,
  type CoachingOption,
  type CoachingQuestion,
} from "@/lib/coaching-listing";

export type CoachingDraft = {
  title: string;
  description: string;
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
  startWithinAmount: string;
  startWithinUnit: "minutes" | "hours" | "days";
  availabilityNotes: string;
  buyersCanSuggestTime: boolean;
  allowCustomRequest: boolean;
  questions: CoachingQuestion[];
};

let optionSeq = 1;

/** Stable during prerender. New options created after a click still get a unique id. */
export function newOptionId() {
  optionSeq += 1;
  return `opt-${optionSeq}`;
}

export function blankOption(kind: "option" | "package" | "custom" = "option", id = "opt-1"): CoachingOption {
  if (kind === "package") {
    return { id, name: "", description: "", priceType: "fixed_package", priceUsd: 0, durationAmount: 60, durationUnit: "minutes", packageSessions: 5, included: [] };
  }
  if (kind === "custom") {
    return { id, name: "Custom request", description: "Message the coach with what you want to work on and agree a plan and price in chat.", priceType: "custom_quote", priceUsd: 0, included: [] };
  }
  return { id, name: "", description: "", priceType: "per_session", priceUsd: 0, durationAmount: 60, durationUnit: "minutes", included: [] };
}

export function emptyCoachingDraft(): CoachingDraft {
  return {
    title: "",
    description: "",
    media: [],
    videoLink: "",
    styles: [],
    languages: [],
    specialties: [],
    highlights: [],
    classesSpecs: "",
    whereCoach: "",
    options: [blankOption("option", "opt-1")],
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    usualHours: "",
    startWithinAmount: "2",
    startWithinUnit: "hours",
    availabilityNotes: "",
    buyersCanSuggestTime: true,
    allowCustomRequest: true,
    questions: [],
  };
}

export function draftFromListing(listing: CoachingListingLike): CoachingDraft {
  const view = coachingView(listing);
  return {
    title: listing.title ?? "",
    description: listing.description ?? "",
    media: view.media,
    videoLink: view.videoLink,
    styles: view.styles,
    languages: view.languages,
    specialties: view.specialties,
    highlights: view.highlights,
    classesSpecs: view.classesSpecs,
    whereCoach: view.whereCoach,
    options: view.options.length ? view.options : [blankOption("option")],
    days: view.days.length ? view.days : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    usualHours: view.usualHours,
    startWithinAmount: view.startWithinAmount ? String(view.startWithinAmount) : "2",
    startWithinUnit: view.startWithinUnit,
    availabilityNotes: view.custom ? view.availabilityNotes : listing.availability ?? "",
    buyersCanSuggestTime: view.buyersCanSuggestTime,
    allowCustomRequest: view.allowCustomRequest,
    questions: view.questions,
  };
}

export function draftPayload(draft: CoachingDraft): CoachingCustomFields & { title: string; description: string; screenshots: string[] } {
  return {
    title: draft.title,
    description: draft.description,
    screenshots: draft.media.map((item) => item.url),
    media: draft.media,
    videoLink: draft.videoLink,
    styles: draft.styles,
    languages: draft.languages,
    specialties: draft.specialties,
    highlights: draft.highlights,
    classesSpecs: draft.classesSpecs,
    whereCoach: draft.whereCoach,
    options: draft.options,
    days: draft.days,
    usualHours: draft.usualHours,
    startWithinAmount: Number(draft.startWithinAmount) || undefined,
    startWithinUnit: draft.startWithinUnit,
    availabilityNotes: draft.availabilityNotes,
    buyersCanSuggestTime: draft.buyersCanSuggestTime,
    allowCustomRequest: draft.allowCustomRequest,
    questions: draft.questions,
  };
}

export function listingFromDraft(draft: CoachingDraft, gameSlug: string): CoachingListingLike {
  const payload = draftPayload(draft);
  return {
    id: "preview",
    gameSlug,
    ...payload,
    title: draft.title || "Your coaching title",
    description: draft.description,
    priceUsd: 0,
    startWithinAmount: Number(draft.startWithinAmount) || undefined,
  } as CoachingListingLike;
}

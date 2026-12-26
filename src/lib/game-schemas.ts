import data from "../../data/game-listing-schemas.json";

export type CategoryId = "boosting" | "accounts" | "currency" | "coaching";

export type RealmInfo = { name: string; type?: string; subregion?: string };

export type RaidRun = {
  id: string;
  raidName: string;
  difficulty: string;
  startUtc: string;
  displayTimeZone: string;
  lootType: string;
  openSlots: number;
  pricePerSlotUsd: number;
  region?: string;
  realm?: string;
  faction?: string;
  playMode?: string;
};

export type ListingSpec = {
  platform?: string;
  region?: string;
  realm?: string;
  realmType?: string;
  faction?: string;
  ruleset?: string;
  dataCenter?: string;
  world?: string;
  server?: string;
  league?: string;
  serviceType?: string;
  playMode?: string;
  currentRank?: string;
  targetRank?: string;
  lootOption?: string;
  highlights?: Record<string, string>;
  coachingFormat?: string;
  currencyUnit?: string;
  currencyOther?: boolean;
  raidRuns?: RaidRun[];
  rankStepPrices?: Record<string, number>;
  rpPricePerBlock?: number;
  streamEnabled?: boolean;
  streamBoosters?: { id: string; name: string; platform: "twitch" | "kick" | "youtube"; url: string; watchCode: string }[];
};

type BoostingSchema = {
  serviceTypes?: string[];
  ranks?: string[] | null;
  rankSystems?: Record<string, string[]>;
  playModes?: string[];
  lootOptions?: string[];
  raids?: string[];
  difficulties?: string[];
  raidCalendar?: boolean;
};

export type GameSchema = {
  slug: string;
  name: string;
  genre: string;
  supportedCategories: CategoryId[];
  platforms: string[];
  regions: string[];
  serverModel: string;
  realms?: Record<string, RealmInfo[]>;
  rulesets?: string[];
  factions?: string[];
  dataCenters?: Record<string, { region?: string; worlds: string[] }>;
  servers?: Record<string, string[]> | string[];
  leagues?: string[];
  modes?: string[];
  gameModes?: string[];
  currency?: { unitName?: string; unitLabel?: string; deliveryMethods?: string[]; notes?: string };
  currencyTypes?: string[];
  boosting?: BoostingSchema;
  accounts?: { highlightFields?: string[] };
  coaching?: { formats?: string[]; topics?: string[] };
  notes?: string;
};

export type ServerModel = "realm" | "ruleset" | "dataCenter" | "regionServer" | "league" | "none";

const games = data.games as GameSchema[];
const bySlug = new Map(games.map((game) => [game.slug, game]));

export function listGameSchemas() {
  return games;
}

export function getGameSchema(slug: string) {
  return bySlug.get(slug) ?? null;
}

export function supportedCategories(slug: string): CategoryId[] {
  return getGameSchema(slug)?.supportedCategories ?? ["boosting", "accounts", "coaching"];
}

export function supportsCategory(slug: string, category: CategoryId) {
  return supportedCategories(slug).includes(category);
}

export function gamesForCategory(category: CategoryId) {
  return games.filter((game) => game.supportedCategories.includes(category));
}

export function serverModelOf(schema: GameSchema | null): ServerModel {
  const raw = schema?.serverModel ?? "";
  if (raw === "realm" || raw.startsWith("realm")) return "realm";
  if (raw === "ruleset") return "ruleset";
  if (raw.includes("dataCenter")) return "dataCenter";
  if (schema?.leagues?.length || schema?.modes?.length || schema?.gameModes?.length || raw.includes("league") || raw.includes("edition")) return "league";
  if (schema?.servers && (Array.isArray(schema.servers) ? schema.servers.length > 0 : Object.keys(schema.servers).length > 0)) return "regionServer";
  return "none";
}

export function showPlatform(schema: GameSchema | null) {
  return (schema?.platforms.length ?? 0) > 1;
}

export function showRegion(schema: GameSchema | null) {
  return (schema?.regions.length ?? 0) > 1 && !(schema?.regions.length === 1 && schema.regions[0] === "Global");
}

export function realmRegionKey(schema: GameSchema, region: string) {
  const keys = Object.keys(schema.realms ?? {});
  if (keys.includes(region)) return region;
  const hit = keys.find((key) => region.startsWith(key) || region.includes(key));
  return hit ?? keys[0] ?? "";
}

export function realmsFor(schema: GameSchema, region: string): RealmInfo[] {
  const key = realmRegionKey(schema, region);
  return schema.realms?.[key] ?? [];
}

export function isAnyServer(value: string | null | undefined) {
  return /^any(\s+server)?$/i.test((value ?? "").trim());
}

export function serverDisplay(value: string | null | undefined, realmType?: string | null) {
  const text = (value ?? "").trim();
  if (!text) return "";
  if (isAnyServer(text)) return "Any Server";
  return realmType?.trim() ? `${text} (${realmType.trim()})` : text;
}

export function dataCenterNames(schema: GameSchema) {
  return Object.keys(schema.dataCenters ?? {});
}

export function worldsFor(schema: GameSchema, dataCenter: string) {
  return schema.dataCenters?.[dataCenter]?.worlds ?? [];
}

export function serverGroups(schema: GameSchema): { region: string; servers: string[] }[] {
  const servers = schema.servers;
  if (!servers) return [];
  if (Array.isArray(servers)) return [{ region: schema.regions[0] ?? "All", servers }];
  return Object.entries(servers).map(([region, list]) => ({ region, servers: list }));
}

export function leaguesFor(schema: GameSchema) {
  return schema.leagues ?? schema.modes ?? schema.gameModes ?? [];
}

export function allowCustomServer(schema: GameSchema) {
  return (schema.notes ?? "").toLowerCase().includes("request a server") || schema.slug === "aion-2";
}

export function currencyOf(schema: GameSchema | null) {
  return schema?.currency ?? null;
}

export const OTHER_CURRENCY_TYPE = "Other";
export const OTHER_CURRENCY_LABEL = "Other (type your own currency)";

export function currencyTypesFor(slug: string) {
  return getGameSchema(slug)?.currencyTypes ?? [];
}

export function hasCurrencyTypeChoice(slug: string) {
  return currencyTypesFor(slug).length > 1;
}

export function defaultCurrencyType(slug: string) {
  return currencyTypesFor(slug)[0] ?? getGameSchema(slug)?.currency?.unitName ?? "";
}

export function isDefaultCurrencyUnit(slug: string, unit: string | null | undefined) {
  const text = (unit ?? "").trim().toLowerCase();
  if (!text) return false;
  const schema = getGameSchema(slug);
  const names = [
    schema?.currency?.unitName,
    schema?.currency?.unitLabel?.replace(/^per\s+/i, ""),
    defaultCurrencyType(slug),
    "divine orb",
    "divine orbs",
  ]
    .filter((item): item is string => Boolean(item))
    .map((item) => item.trim().toLowerCase());
  return names.includes(text);
}

export function listedCurrencyType(slug: string, unit: string | null | undefined) {
  const text = (unit ?? "").trim();
  if (!text) return "";
  const match = currencyTypesFor(slug).find((item) => item.toLowerCase() === text.toLowerCase());
  if (match) return match;
  if (isDefaultCurrencyUnit(slug, text)) return defaultCurrencyType(slug);
  return "";
}

export function cleanCurrencyName(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function chosenCurrencyUnit(slug: string, spec?: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null) {
  if (!hasCurrencyTypeChoice(slug)) return "";
  if (spec?.currencyOther) return cleanCurrencyName(spec.currencyUnit);
  const listed = listedCurrencyType(slug, spec?.currencyUnit);
  if (listed) return listed;
  return cleanCurrencyName(spec?.currencyUnit);
}

export function listingHasChosenCurrency(slug: string, spec?: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null) {
  return Boolean(chosenCurrencyUnit(slug, spec));
}

export function sellerCurrencyPriceLabel(slug: string, spec?: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null) {
  if (!hasCurrencyTypeChoice(slug)) return getGameSchema(slug)?.currency?.unitLabel ?? "Price per unit";
  if (spec?.currencyOther && !cleanCurrencyName(spec.currencyUnit)) return "per currency unit";
  const unit = chosenCurrencyUnit(slug, spec) || defaultCurrencyType(slug);
  return `per ${unit}`;
}

export function buyerCurrencyPriceLabel(slug: string, spec: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null | undefined, fallback: string) {
  const chosen = chosenCurrencyUnit(slug, spec);
  if (!chosen || isDefaultCurrencyUnit(slug, chosen)) return fallback;
  return `per ${chosen}`;
}

export function buyerCurrencyTitleUnit(slug: string, spec: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null | undefined, fallback: string) {
  const chosen = chosenCurrencyUnit(slug, spec);
  if (!chosen || isDefaultCurrencyUnit(slug, chosen)) return fallback;
  return chosen;
}

export function buyerCurrencyUnitName(slug: string, spec: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null | undefined, fallback: string) {
  const chosen = chosenCurrencyUnit(slug, spec);
  if (!chosen) return fallback;
  if (isDefaultCurrencyUnit(slug, chosen)) return fallback;
  return chosen;
}

export function listingCurrencySaveError(slug: string, spec?: Pick<ListingSpec, "currencyUnit" | "currencyOther"> | null) {
  if (!hasCurrencyTypeChoice(slug)) return "";
  if (spec?.currencyOther) {
    return cleanCurrencyName(spec.currencyUnit) ? "" : "Type the currency name.";
  }
  const unit = chosenCurrencyUnit(slug, spec) || defaultCurrencyType(slug);
  if (!unit) return "Choose a currency type.";
  if (!listedCurrencyType(slug, unit) && !isDefaultCurrencyUnit(slug, unit)) return "Choose a currency type, or pick Other and type its name.";
  return "";
}

export function normalizeListingCurrency(slug: string, spec: ListingSpec | undefined): ListingSpec | undefined {
  if (!spec || !hasCurrencyTypeChoice(slug)) return spec;
  if (spec.currencyOther) {
    const name = cleanCurrencyName(spec.currencyUnit);
    return { ...spec, currencyOther: true, currencyUnit: name };
  }
  const listed = listedCurrencyType(slug, spec.currencyUnit) || defaultCurrencyType(slug);
  return { ...spec, currencyOther: false, currencyUnit: listed };
}

export function boostingOf(schema: GameSchema | null) {
  return schema?.boosting ?? null;
}

export function raidCalendarEnabled(schema: GameSchema | null) {
  return Boolean(schema?.boosting?.raidCalendar);
}

export function isRaidService(serviceType: string) {
  return /raid/i.test(serviceType);
}

export function defaultListingSpec(slug: string, mode: "boost" | "account" | "currency" | "session"): ListingSpec {
  const schema = getGameSchema(slug);
  if (!schema) return {};
  const spec: ListingSpec = {};
  if (showPlatform(schema)) spec.platform = schema.platforms[0];
  if (showRegion(schema)) spec.region = schema.regions[0];
  const model = serverModelOf(schema);
  const optionalServer = mode === "boost" || mode === "account";
  if (model === "realm" || model === "ruleset") spec.faction = schema.factions?.[0] ?? "Alliance";
  if (optionalServer && (model === "realm" || model === "ruleset")) spec.realm = "Any";
  if (model === "ruleset" && schema.rulesets?.[0]) spec.ruleset = schema.rulesets[0];
  if (model === "dataCenter") {
    const dataCenter = dataCenterNames(schema)[0];
    if (dataCenter) {
      spec.dataCenter = dataCenter;
      spec.world = optionalServer ? "Any" : worldsFor(schema, dataCenter)[0];
    }
  }
  if (model === "regionServer") {
    const group = serverGroups(schema)[0];
    if (optionalServer) spec.server = "Any";
    else if (group?.servers[0]) spec.server = group.servers[0];
    if (group?.region) spec.region = spec.region || group.region;
  }
  if (model === "league") {
    const league = leaguesFor(schema)[0];
    if (league) spec.league = optionalServer ? "Any" : league;
  }
  if (optionalServer && model === "none") spec.server = spec.server || "Any";
  const boost = boostingOf(schema);
  if (mode === "boost" && boost) {
    if (boost.serviceTypes?.[0]) spec.serviceType = boost.serviceTypes[0];
    if (boost.playModes?.[0]) spec.playMode = boost.playModes[0];
    if (boost.lootOptions?.[0] && isRaidService(spec.serviceType ?? "")) spec.lootOption = boost.lootOptions[0];
  }
  if (mode === "currency" && schema.currency?.deliveryMethods?.[0]) {
    spec.currencyUnit = hasCurrencyTypeChoice(slug) ? defaultCurrencyType(slug) : schema.currency.unitName;
    spec.currencyOther = false;
    spec.highlights = { delivery: schema.currency.deliveryMethods[0] };
  }
  if (mode === "session" && schema.coaching?.formats?.[0]) spec.coachingFormat = schema.coaching.formats[0];
  return spec;
}

export function specSummary(spec: ListingSpec | undefined): string[] {
  if (!spec) return [];
  const highlights = spec.highlights ? Object.entries(spec.highlights).filter(([, value]) => value.trim()).map(([key, value]) => `${key}: ${value}`) : [];
  return [
    spec.platform,
    spec.region,
    spec.realm ? serverDisplay(spec.realm, spec.realmType) : "",
    spec.ruleset,
    spec.dataCenter,
    spec.world,
    spec.server,
    spec.league,
    spec.faction,
    spec.serviceType,
    spec.playMode,
    spec.currentRank && spec.targetRank ? `${spec.currentRank} to ${spec.targetRank}` : spec.currentRank || spec.targetRank,
    spec.lootOption,
    spec.coachingFormat,
    spec.currencyUnit,
    ...highlights,
  ].filter((item): item is string => Boolean(item && item.trim()));
}

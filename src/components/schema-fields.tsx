"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { CurrencyTypePicker } from "@/components/currency-type-picker";
import { isWowGoldGame } from "@/lib/wow-gold";
import {
  allowCustomServer,
  boostingOf,
  currencyOf,
  hasCurrencyTypeChoice,
  dataCenterNames,
  defaultListingSpec,
  getGameSchema,
  isRaidService,
  leaguesFor,
  raidCalendarEnabled,
  isAnyServer,
  realmsFor,
  serverGroups,
  serverModelOf,
  showPlatform,
  showRegion,
  worldsFor,
  type ListingSpec,
  type RaidRun,
} from "@/lib/game-schemas";

type Mode = "boost" | "account" | "currency" | "session";

const categoryOf: Record<Mode, "boosting" | "accounts" | "currency" | "coaching"> = {
  boost: "boosting",
  account: "accounts",
  currency: "currency",
  session: "coaching",
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#8b98a5]">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

const inputClass = "h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white";

export function SchemaFields({ mode, gameSlug, value, onChange }: { mode: Mode; gameSlug: string; value: ListingSpec; onChange: (next: ListingSpec) => void }) {
  const schema = getGameSchema(gameSlug);
  const model = serverModelOf(schema);
  const [realmQuery, setRealmQuery] = useState("");
  const [serverQuery, setServerQuery] = useState("");
  const patch = (next: Partial<ListingSpec>) => onChange({ ...value, ...next });
  const realms = schema && model === "realm" ? realmsFor(schema, value.region || schema.regions[0] || "") : [];
  const realmHits = useMemo(() => {
    const needle = realmQuery.trim().toLowerCase();
    return realms.filter((realm) => !needle || realm.name.toLowerCase().includes(needle)).slice(0, 20);
  }, [realms, realmQuery]);
  const groups = schema && model === "regionServer" ? serverGroups(schema) : [];
  const servers = groups.find((group) => group.region === (value.region || groups[0]?.region))?.servers ?? groups[0]?.servers ?? [];
  const serverHits = servers.filter((item) => !serverQuery.trim() || item.toLowerCase().includes(serverQuery.trim().toLowerCase())).slice(0, 20);
  const boost = boostingOf(schema);
  const currency = currencyOf(schema);
  const highlights = schema?.accounts?.highlightFields ?? [];
  const formats = schema?.coaching?.formats ?? [];
  const serviceType = value.serviceType || boost?.serviceTypes?.[0] || "";

  useEffect(() => {
    setRealmQuery("");
    setServerQuery("");
  }, [gameSlug]);

  useEffect(() => {
    const defaults = defaultListingSpec(gameSlug, mode);
    const merged: ListingSpec = { ...defaults };
    for (const [key, field] of Object.entries(value) as Array<[keyof ListingSpec, ListingSpec[keyof ListingSpec]]>) {
      if (field === undefined || field === "") continue;
      if (field && typeof field === "object" && !Array.isArray(field) && Object.keys(field).length === 0) continue;
      merged[key] = field as never;
    }
    if (value.currencyOther) {
      merged.currencyOther = true;
      merged.currencyUnit = value.currencyUnit ?? "";
    }
    if (JSON.stringify(merged) !== JSON.stringify(value)) onChange(merged);
  }, [gameSlug, mode]);

  if (!schema) return null;

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {showPlatform(schema) ? (
        <Field label="Platform">
          <select className={inputClass} value={value.platform || schema.platforms[0]} onChange={(event) => patch({ platform: event.target.value })}>
            {schema.platforms.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {showRegion(schema) ? (
        <Field label="Region">
          <select className={inputClass} value={value.region || schema.regions[0]} onChange={(event) => patch({ region: event.target.value, realm: "", server: "", world: "" })}>
            {schema.regions.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {model === "realm" && !(mode === "currency" && isWowGoldGame(gameSlug)) ? (
        <Field label="Realm">
          <input className={inputClass} value={realmQuery || (isAnyServer(value.realm) ? "Any" : value.realm) || ""} placeholder="Search realms" onChange={(event) => { setRealmQuery(event.target.value); patch({ realm: event.target.value, realmType: isAnyServer(event.target.value) ? "" : value.realmType }); }} />
          <ul className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-[#0b0d14]">
            {(mode === "boost" || mode === "account") && (!realmQuery || "any".includes(realmQuery.trim().toLowerCase()) || "any server".includes(realmQuery.trim().toLowerCase())) ? (
              <li>
                <button type="button" className="block w-full px-3 py-2 text-left text-sm font-semibold text-[#c4b5fd] hover:bg-white/5" onClick={() => { patch({ realm: "Any", realmType: "" }); setRealmQuery(""); }}>
                  Any
                </button>
              </li>
            ) : null}
            {realmQuery ? realmHits.map((realm) => (
                <li key={realm.name}>
                  <button type="button" className="block w-full px-3 py-2 text-left text-sm text-white hover:bg-white/5" onClick={() => { patch({ realm: realm.name, realmType: realm.type }); setRealmQuery(""); }}>
                    {realm.name} <span className="text-[#8b98a5]">{[realm.type, realm.subregion].filter(Boolean).join(" · ")}</span>
                  </button>
                </li>
              )) : null}
          </ul>
        </Field>
      ) : null}
      {(model === "realm" || model === "ruleset") && !(mode === "currency" && isWowGoldGame(gameSlug)) ? (
        <Field label="Faction">
          <select className={inputClass} value={value.faction || "Alliance"} onChange={(event) => patch({ faction: event.target.value })}>
            {(schema.factions ?? ["Alliance", "Horde"]).map((item) => <option key={item}>{item}</option>)}
            <option>Both</option>
          </select>
        </Field>
      ) : null}
      {model === "ruleset" ? (
        <Field label="Ruleset">
          <select className={inputClass} value={value.ruleset || schema.rulesets?.[0]} onChange={(event) => patch({ ruleset: event.target.value })}>
            {(schema.rulesets ?? []).map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {model === "dataCenter" ? (
        <>
          <Field label="Data center">
            <select className={inputClass} value={value.dataCenter || dataCenterNames(schema)[0]} onChange={(event) => patch({ dataCenter: event.target.value, world: "" })}>
              {dataCenterNames(schema).map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="World">
            <select className={inputClass} value={value.world || (mode === "boost" || mode === "account" ? "Any" : worldsFor(schema, value.dataCenter || dataCenterNames(schema)[0])[0])} onChange={(event) => patch({ world: event.target.value })}>
              {mode === "boost" || mode === "account" ? <option>Any</option> : null}
              {worldsFor(schema, value.dataCenter || dataCenterNames(schema)[0]).map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
        </>
      ) : null}
      {model === "regionServer" ? (
        <Field label="Server">
          <input className={inputClass} value={serverQuery || value.server || ""} placeholder="Search servers" onChange={(event) => { setServerQuery(event.target.value); patch({ server: event.target.value }); }} />
          {serverQuery ? (
            <ul className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-[#0b0d14]">
              {(mode === "boost" || mode === "account") && (!serverQuery || "any".includes(serverQuery.trim().toLowerCase()) || "any server".includes(serverQuery.trim().toLowerCase())) ? (
                <li><button type="button" className="block w-full px-3 py-2 text-left text-sm font-semibold text-[#c4b5fd] hover:bg-white/5" onClick={() => { patch({ server: "Any" }); setServerQuery(""); }}>Any</button></li>
              ) : null}
              {serverHits.map((item) => (
                <li key={item}><button type="button" className="block w-full px-3 py-2 text-left text-sm text-white hover:bg-white/5" onClick={() => { patch({ server: item }); setServerQuery(""); }}>{item}</button></li>
              ))}
              {allowCustomServer(schema) ? <li className="px-3 py-2 text-xs text-[#8b98a5]">Other / request a server: keep the name you typed.</li> : null}
            </ul>
          ) : null}
        </Field>
      ) : null}
      {model === "league" ? (
        <Field label="League / mode">
          <select className={inputClass} value={value.league || (mode === "boost" || mode === "account" ? "Any" : leaguesFor(schema)[0])} onChange={(event) => patch({ league: event.target.value })}>
            {mode === "boost" || mode === "account" ? <option>Any</option> : null}
            {leaguesFor(schema).map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {mode === "currency" && hasCurrencyTypeChoice(gameSlug) ? (
        <CurrencyTypePicker gameSlug={gameSlug} value={value} onChange={onChange} />
      ) : null}
      {mode === "currency" && currency ? (
        <Field label="Delivery">
          <div className="flex flex-wrap gap-2">
            {(currency.deliveryMethods ?? []).map((method) => {
              const selected = (value.highlights?.delivery ?? "").split(",").map((item) => item.trim()).filter(Boolean);
              const on = selected.includes(method);
              return (
                <label key={method} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-white">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => {
                      const next = on ? selected.filter((item) => item !== method) : [...selected, method];
                      patch({ highlights: { ...value.highlights, delivery: next.join(", ") } });
                    }}
                  />
                  {method}
                </label>
              );
            })}
          </div>
        </Field>
      ) : null}
      {mode === "boost" && boost?.serviceTypes?.length ? (
        <Field label="Service">
          <select className={inputClass} value={value.serviceType || boost.serviceTypes[0]} onChange={(event) => patch({ serviceType: event.target.value })}>
            {boost.serviceTypes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {mode === "boost" && boost?.playModes?.length ? (
        <Field label="Play mode">
          <select className={inputClass} value={value.playMode || boost.playModes[0]} onChange={(event) => patch({ playMode: event.target.value })}>
            {boost.playModes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {mode === "boost" && boost?.lootOptions?.length && isRaidService(serviceType) ? (
        <Field label="Loot">
          <select className={inputClass} value={value.lootOption || boost.lootOptions[0]} onChange={(event) => patch({ lootOption: event.target.value })}>
            {boost.lootOptions.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {mode === "account" ? highlights.map((field) => (
        <Field key={field} label={field}>
          <input className={inputClass} value={value.highlights?.[field] ?? ""} onChange={(event) => patch({ highlights: { ...value.highlights, [field]: event.target.value } })} />
        </Field>
      )) : null}
      {mode === "session" && formats.length ? (
        <Field label="Format">
          <select className={inputClass} value={value.coachingFormat || formats[0]} onChange={(event) => patch({ coachingFormat: event.target.value })}>
            {formats.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}
      {mode === "boost" && raidCalendarEnabled(schema) && isRaidService(serviceType) ? (
        <div className="sm:col-span-2">
          <RaidRunBuilder schemaRaids={boost?.raids ?? []} difficulties={boost?.difficulties ?? ["Normal"]} loot={boost?.lootOptions ?? []} value={value.raidRuns ?? []} onChange={(raidRuns) => patch({ raidRuns })} />
        </div>
      ) : null}
    </div>
  );
}

function RaidRunBuilder({ schemaRaids, difficulties, loot, value, onChange }: { schemaRaids: string[]; difficulties: string[]; loot: string[]; value: RaidRun[]; onChange: (runs: RaidRun[]) => void }) {
  const [custom, setCustom] = useState("");
  const [raidName, setRaidName] = useState(schemaRaids[0] ?? "");
  const [difficulty, setDifficulty] = useState(difficulties[0] ?? "Normal");
  const [lootType, setLootType] = useState(loot[0] ?? "Group Loot");
  const [when, setWhen] = useState("");
  const [slots, setSlots] = useState("8");
  const [price, setPrice] = useState("");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  function add() {
    const name = raidName === "Custom" ? custom.trim() : raidName;
    const amount = Number(price);
    if (!name || !when || !(amount > 0) || !(Number(slots) > 0)) return;
    const start = new Date(when);
    if (Number.isNaN(start.getTime())) return;
    const startUtc = start.toISOString();
    const duplicate = value.some((run) => run.raidName === name && run.difficulty === difficulty && run.lootType === lootType && run.startUtc === startUtc);
    if (duplicate) return;
    onChange([...value, {
      id: crypto.randomUUID(),
      raidName: name,
      difficulty,
      startUtc,
      displayTimeZone: zone,
      lootType,
      openSlots: Math.floor(Number(slots)),
      pricePerSlotUsd: amount,
    }]);
    setPrice("");
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b0d14] p-3">
      <p className="text-sm font-bold text-white">Raid calendar</p>
      <p className="mt-1 text-xs text-[#8b98a5]">Times are saved in UTC and shown in {zone}.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <select className={inputClass} value={raidName} onChange={(event) => setRaidName(event.target.value)}>
          {schemaRaids.map((item) => <option key={item}>{item}</option>)}
          <option>Custom</option>
        </select>
        {raidName === "Custom" ? <input className={inputClass} value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="Raid name" /> : null}
        <select className={inputClass} value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>{difficulties.map((item) => <option key={item}>{item}</option>)}</select>
        <select className={inputClass} value={lootType} onChange={(event) => setLootType(event.target.value)}>{loot.map((item) => <option key={item}>{item}</option>)}</select>
        <input className={inputClass} type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} />
        <input className={inputClass} inputMode="numeric" value={slots} onChange={(event) => setSlots(event.target.value)} placeholder="Open slots" />
        <input className={inputClass} inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Price per slot (USD)" />
      </div>
      <button type="button" onClick={add} className="mt-3 h-10 rounded-xl border border-[#c4b5fd] px-3 text-sm font-bold text-[#c4b5fd]">Add run</button>
      <ul className="mt-3 space-y-2">
        {value.map((run) => (
          <li key={run.id} className="flex items-center justify-between gap-2 text-sm text-white">
            <span>{run.raidName} · {run.difficulty} · {new Date(run.startUtc).toLocaleString()} · {run.openSlots} slots · ${run.pricePerSlotUsd}</span>
            <button type="button" className="text-[#8b98a5]" onClick={() => onChange(value.filter((item) => item.id !== run.id))}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { categoryOf };

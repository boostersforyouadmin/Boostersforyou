export type ScheduleWindow = {
  timeZone: string;
  label: string;
  startHour: number;
  endHour: number;
};

export type SchedulePattern = { label: string; hour: number; minute: number };

export type ScheduleConfig = {
  days: number;
  spots: number;
  windows?: ScheduleWindow[];
  pattern?: SchedulePattern[];
};

export type ScheduleSlot = {
  id: string;
  start: string;
  spots: number;
  windowLabel: string;
};

function zonedParts(date: Date, timeZone: string) {
  const bag: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(date)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  return bag;
}

function zonedToUtc(year: number, month: number, day: number, hour: number, timeZone: string) {
  const utc = new Date(Date.UTC(year, month - 1, day, hour, 0, 0));
  const shown = zonedParts(utc, timeZone);
  const shownAsUtc = Date.UTC(Number(shown.year), Number(shown.month) - 1, Number(shown.day), Number(shown.hour), Number(shown.minute));
  return new Date(utc.getTime() - (shownAsUtc - utc.getTime()));
}

function spotsFor(id: string, max: number) {
  let hash = 0;
  for (const char of id) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return (hash % max) + 1;
}

/** Slots from a weekly run pattern, or from hourly windows, skipping times already past. */
export function buildSchedule(config: ScheduleConfig, now = new Date()): ScheduleSlot[] {
  if (config.pattern?.length) {
    const slots: ScheduleSlot[] = [];
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    for (let day = 0; day < config.days; day += 1) {
      const date = new Date(start.getTime() + day * 86400000);
      for (const entry of config.pattern) {
        const when = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), entry.hour, entry.minute));
        if (when.getTime() < now.getTime()) continue;
        const id = `${entry.label}-${when.toISOString()}`;
        slots.push({ id, start: when.toISOString(), spots: spotsFor(id, config.spots), windowLabel: entry.label });
      }
    }
    return slots.sort((a, b) => a.start.localeCompare(b.start));
  }
  const slots: ScheduleSlot[] = [];
  for (const window of config.windows ?? []) {
    const today = zonedParts(now, window.timeZone);
    const cursor = new Date(Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day)));
    for (let day = 0; day < config.days; day += 1) {
      const date = new Date(cursor.getTime() + day * 86400000);
      for (let hour = window.startHour; hour <= window.endHour; hour += 1) {
        const start = zonedToUtc(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), hour, window.timeZone);
        if (start.getTime() < now.getTime()) continue;
        const id = `${window.label}-${start.toISOString()}`;
        slots.push({ id, start: start.toISOString(), spots: spotsFor(id, config.spots), windowLabel: window.label });
      }
    }
  }
  const seen = new Set<string>();
  return slots
    .filter((slot) => (seen.has(slot.start) ? false : (seen.add(slot.start), true)))
    .sort((a, b) => a.start.localeCompare(b.start));
}

// Address of the cnight-calendar Cloudflare Worker (see calendar-worker/).
// After the first deploy, put the workers.dev address here, for example
// "https://cnight-calendar.<your-subdomain>.workers.dev".
// A VITE_CALENDAR_API build variable overrides it.
const DEPLOYED_CALENDAR_API = "https://cnight-calendar.ab592769.workers.dev";

export const CALENDAR_API: string = (
  (import.meta.env.VITE_CALENDAR_API as string | undefined) ||
  DEPLOYED_CALENDAR_API
).replace(/\/+$/, "");

export const PERTH_TIME_ZONE = "Australia/Perth";
// Perth has no daylight saving, so it is always UTC+8.
const PERTH_OFFSET = "+08:00";

export const CATEGORY_LABELS: Record<string, { label: string; emoji: string }> =
  {
    beers: { label: "Beers", emoji: "🍺" },
    adventure: { label: "Adventure", emoji: "🧗" },
    food: { label: "Food", emoji: "🍜" },
    chill: { label: "Chill", emoji: "🛋️" },
    other: { label: "Something else", emoji: "✨" },
  };

export interface PublicSlot {
  id: number;
  startsAt: string;
  endsAt: string;
  taken: boolean;
}

export interface AdminSlot {
  id: number;
  startsAt: string;
  endsAt: string;
  booking: null | {
    id: number;
    name: string;
    category: string;
    description: string;
    bookedAt: string;
  };
}

export class CalendarError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export async function calendarFetch<T>(
  path: string,
  init: RequestInit & { adminToken?: string } = {}
): Promise<T> {
  if (!CALENDAR_API) {
    throw new CalendarError(0, "The calendar isn't live yet. Check back soon!");
  }
  const { adminToken, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(`${CALENDAR_API}${path}`, {
      ...rest,
      headers: {
        ...(rest.body ? { "Content-Type": "application/json" } : {}),
        ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new CalendarError(0, "Couldn't reach the calendar. Try again in a bit.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new CalendarError(
      response.status,
      (data as { error?: string }).error ?? "Something went wrong"
    );
  }
  return data as T;
}

/** "2027-01-10" + "18:00" in Perth time, as a Date. */
export function perthDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${PERTH_OFFSET}`);
}

/** Today's date in Perth as YYYY-MM-DD. */
export function perthToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PERTH_TIME_ZONE,
  }).format(new Date());
}

/** YYYY-MM-DD key for grouping a time by its Perth day. */
export function perthDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PERTH_TIME_ZONE,
  }).format(new Date(iso));
}

export function formatPerthDay(iso: string): string {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: PERTH_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));
}

export function formatPerthTime(iso: string): string {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: PERTH_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date(iso))
    .replace(/\s/g, "")
    .toLowerCase();
}

export function formatPerthRange(startsAt: string, endsAt: string): string {
  return `${formatPerthTime(startsAt)} to ${formatPerthTime(endsAt)}`;
}

export function groupByPerthDay<T extends { startsAt: string }>(
  slots: T[]
): { day: string; label: string; slots: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const slot of slots) {
    const key = perthDayKey(slot.startsAt);
    groups.set(key, [...(groups.get(key) ?? []), slot]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, daySlots]) => ({
      day,
      label: formatPerthDay(daySlots[0].startsAt),
      slots: daySlots,
    }));
}

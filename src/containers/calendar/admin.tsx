import { useEffect, useState } from "react";
import classNames from "classnames";
import {
  AdminSlot,
  CATEGORY_LABELS,
  CalendarError,
  calendarFetch,
  formatPerthRange,
  groupByPerthDay,
  perthDateTime,
  perthToday,
} from "../../data/calendar";

const TOKEN_KEY = "calendar-admin-token";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const panel =
  "bg-neutral-900/70 border-2 border-neutral-500/50 backdrop-blur-sm rounded-2xl p-3.5 lg:p-5";
const input =
  "rounded-xl bg-neutral-950/70 border-2 border-neutral-700 focus:border-cyan-300 outline-none px-3 py-2 text-white font-sans";

export default function CalendarAdmin() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY) ?? ""
  );
  const [tokenInput, setTokenInput] = useState("");
  const [slots, setSlots] = useState<AdminSlot[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [reloadKey, setReloadKey] = useState(0);
  const load = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    if (!token) return;
    let active = true;
    calendarFetch<{ slots: AdminSlot[] }>("/api/admin/slots", {
      adminToken: token,
    })
      .then((data) => {
        if (!active) return;
        setSlots(data.slots);
        setError("");
      })
      .catch((err: Error) => {
        if (!active) return;
        if (err instanceof CalendarError && err.status === 401) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken("");
        }
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, reloadKey]);

  async function remove(path: string, question: string) {
    if (!window.confirm(question)) return;
    try {
      await calendarFetch(path, { method: "DELETE", adminToken: token });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (!token) {
    return (
      <div className="flex flex-col max-w-md w-full mx-auto p-3.5 lg:p-5 sm:pt-10 text-white">
        <form
          className={classNames(panel, "flex flex-col gap-y-3")}
          onSubmit={(event) => {
            event.preventDefault();
            sessionStorage.setItem(TOKEN_KEY, tokenInput);
            setToken(tokenInput);
            setTokenInput("");
          }}
        >
          <h1 className="font-bold text-2xl">Calendar admin</h1>
          <input
            type="password"
            className={input}
            placeholder="Admin password"
            value={tokenInput}
            onChange={(event) => setTokenInput(event.target.value)}
            autoComplete="current-password"
            required
          />
          {error && <p className="text-red-300 text-sm font-sans">{error}</p>}
          <button
            type="submit"
            className="rounded-xl bg-cyan-300 text-black font-bold px-5 py-2.5"
          >
            Open
          </button>
        </form>
      </div>
    );
  }

  const days = groupByPerthDay(slots);
  const bookedCount = slots.filter((slot) => slot.booking).length;

  return (
    <div className="flex flex-col max-w-3xl w-full mx-auto p-3.5 lg:p-5 sm:pt-10 gap-y-5 text-white">
      <div className={classNames(panel, "flex flex-row items-center justify-between gap-x-3")}>
        <div>
          <h1 className="font-bold text-2xl">Calendar admin</h1>
          <p className="text-sm text-neutral-400 font-sans mt-1">
            {slots.length} slots, {bookedCount} booked
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem(TOKEN_KEY);
            setToken("");
          }}
          className="rounded-xl border-2 border-neutral-700 px-4 py-2 text-sm text-neutral-300"
        >
          Lock
        </button>
      </div>

      <AddSlots token={token} onAdded={load} />

      {error && <p className="text-red-300 text-sm font-sans">{error}</p>}

      <div className={panel}>
        <h2 className="font-bold text-xl">Slots</h2>
        {loading && slots.length === 0 && (
          <p className="mt-3 text-neutral-400">Loading...</p>
        )}
        {!loading && slots.length === 0 && (
          <p className="mt-3 text-neutral-400 font-sans">
            No slots yet. Add some above.
          </p>
        )}
        <div className="mt-4 flex flex-col gap-y-5">
          {days.map(({ day, label, slots: daySlots }) => (
            <div key={day}>
              <h3 className="text-sm uppercase tracking-wide text-neutral-400">
                {label}
              </h3>
              <div className="mt-2 flex flex-col gap-y-2">
                {daySlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={classNames(
                      "rounded-xl border-2 px-3 py-2.5",
                      slot.booking
                        ? "border-cyan-300/60 bg-cyan-950/40"
                        : "border-neutral-700 bg-neutral-950/50"
                    )}
                  >
                    <div className="flex flex-row items-center justify-between gap-x-3">
                      <span>{formatPerthRange(slot.startsAt, slot.endsAt)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          remove(
                            `/api/admin/slots/${slot.id}`,
                            slot.booking
                              ? `Delete this slot? ${slot.booking.name}'s booking goes with it.`
                              : "Delete this slot?"
                          )
                        }
                        className="text-xs text-red-300 hover:text-red-200"
                      >
                        Delete slot
                      </button>
                    </div>
                    {slot.booking ? (
                      <div className="mt-2 font-sans text-sm">
                        <p>
                          <span className="font-bold">{slot.booking.name}</span>{" "}
                          <span className="text-neutral-400">
                            {CATEGORY_LABELS[slot.booking.category]?.emoji}{" "}
                            {CATEGORY_LABELS[slot.booking.category]?.label ??
                              slot.booking.category}
                          </span>
                        </p>
                        <p className="text-neutral-200 mt-1 whitespace-pre-wrap break-words">
                          {slot.booking.description}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            remove(
                              `/api/admin/bookings/${slot.booking!.id}`,
                              `Cancel ${slot.booking!.name}'s booking and free the slot?`
                            )
                          }
                          className="mt-2 text-xs text-amber-300 hover:text-amber-200"
                        >
                          Cancel booking
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-neutral-500 font-sans mt-0.5">
                        Free
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AddSlots({ token, onAdded }: { token: string; onAdded: () => void }) {
  const today = perthToday();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("22:00");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function buildSlots() {
    const slots: { startsAt: string; endsAt: string }[] = [];
    // Walk the dates at Perth noon so the weekday is right.
    for (
      let day = perthDateTime(from, "12:00");
      day <= perthDateTime(to, "12:00");
      day = new Date(day.getTime() + 24 * 60 * 60 * 1000)
    ) {
      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Australia/Perth",
      }).format(day);
      const weekday = perthDateTime(date, "12:00").getUTCDay();
      if (!days.includes(weekday)) continue;
      const startsAt = perthDateTime(date, start);
      let endsAt = perthDateTime(date, end);
      // An end like 01:00 means after midnight.
      if (endsAt <= startsAt) {
        endsAt = new Date(endsAt.getTime() + 24 * 60 * 60 * 1000);
      }
      slots.push({
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
      });
    }
    return slots;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const slots = buildSlots();
    if (slots.length === 0) {
      setMessage("Those dates and days don't make any slots.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      for (let i = 0; i < slots.length; i += 100) {
        await calendarFetch("/api/admin/slots", {
          method: "POST",
          adminToken: token,
          body: JSON.stringify({ slots: slots.slice(i, i + 100) }),
        });
      }
      setMessage(`Added ${slots.length} slot${slots.length === 1 ? "" : "s"}.`);
      onAdded();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className={classNames(panel, "flex flex-col gap-y-4")}>
      <h2 className="font-bold text-xl">Add slots</h2>
      <p className="text-sm text-neutral-400 font-sans -mt-2">
        One slot per chosen day between the dates, in Perth time.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-y-1.5 text-sm text-neutral-300">
          From
          <input type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-y-1.5 text-sm text-neutral-300">
          To
          <input type="date" className={input} value={to} min={from} onChange={(e) => setTo(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-y-1.5 text-sm text-neutral-300">
          Starts
          <input type="time" className={input} value={start} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-y-1.5 text-sm text-neutral-300">
          Ends
          <input type="time" className={input} value={end} onChange={(e) => setEnd(e.target.value)} required />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={days.includes(index)}
            onClick={() =>
              setDays((current) =>
                current.includes(index)
                  ? current.filter((value) => value !== index)
                  : [...current, index]
              )
            }
            className={classNames(
              "rounded-full border-2 px-3 py-1 text-sm",
              days.includes(index)
                ? "border-cyan-300 bg-cyan-950/70 text-white"
                : "border-neutral-700 text-neutral-500"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {message && <p className="text-sm font-sans text-neutral-200">{message}</p>}
      <button
        type="submit"
        disabled={saving}
        className="self-start rounded-xl bg-cyan-300 text-black font-bold px-5 py-2.5 disabled:opacity-60"
      >
        {saving ? "Adding..." : "Add slots"}
      </button>
    </form>
  );
}

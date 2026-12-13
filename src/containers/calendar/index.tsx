import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import classNames from "classnames";
import {
  CATEGORY_LABELS,
  CalendarError,
  PublicSlot,
  calendarFetch,
  formatPerthDay,
  formatPerthRange,
  groupByPerthDay,
} from "../../data/calendar";

const CODE_KEY = "calendar-friend-code";
const panel =
  "bg-neutral-900/70 border-2 border-neutral-500/50 backdrop-blur-sm rounded-2xl p-3.5 lg:p-5";
const input =
  "w-full rounded-xl bg-neutral-950/70 border-2 border-neutral-700 focus:border-cyan-300 outline-none px-3 py-2 text-white placeholder:text-neutral-500 font-sans";

export default function Calendar() {
  const [searchParams] = useSearchParams();
  const [slots, setSlots] = useState<PublicSlot[]>([]);
  const [categories, setCategories] = useState<string[]>(
    Object.keys(CATEGORY_LABELS)
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<PublicSlot | null>(null);
  const [booked, setBooked] = useState<PublicSlot | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let active = true;
    calendarFetch<{ slots: PublicSlot[]; categories?: string[] }>(
      "/api/slots"
    )
      .then((data) => {
        if (!active) return;
        setSlots(data.slots);
        if (data.categories?.length) setCategories(data.categories);
        setLoadError("");
      })
      .catch((error: Error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // A shared link like /calendar?code=xyz fills in the friend code.
  useEffect(() => {
    const code = searchParams.get("code");
    if (code) localStorage.setItem(CODE_KEY, code);
  }, [searchParams]);

  const days = groupByPerthDay(slots);
  const freeCount = slots.filter((slot) => !slot.taken).length;

  return (
    <div className="flex flex-col max-w-3xl w-full mx-auto p-3.5 lg:p-5 sm:pt-10 gap-y-5 text-white">
      <div className={panel}>
        <h1 className="font-bold text-3xl sm:text-4xl">Hang out with Caleb</h1>
        <p className="text-cyan-200 mt-2">
          I'm in Perth and free most evenings after 6pm. Grab a slot and tell me
          what you're thinking.
        </p>
        <p className="mt-3 font-sans font-extralight text-neutral-300 text-sm">
          Only the times show here. Nobody else can see who booked or what the
          plan is.
        </p>
      </div>

      <div className="rounded-2xl border-2 border-amber-400/60 bg-amber-950/60 backdrop-blur-sm p-3.5 lg:p-5 font-sans">
        <p className="font-bold text-amber-200">Heads up: I don't have a car</p>
        <p className="text-amber-100/90 text-sm mt-1">
          Pick somewhere I can get to by train or bus, or offer me a lift. Add
          where it is in your description so I can plan the trip.
        </p>
      </div>

      {booked && (
        <div className="rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/60 backdrop-blur-sm p-3.5 lg:p-5 font-sans">
          <p className="font-bold text-emerald-200">You're booked in!</p>
          <p className="text-emerald-100/90 text-sm mt-1">
            {formatPerthDay(booked.startsAt)},{" "}
            {formatPerthRange(booked.startsAt, booked.endsAt)}. I'll see it and
            get in touch.
          </p>
        </div>
      )}

      <div className={panel}>
        <div className="flex flex-row items-baseline justify-between gap-x-3">
          <h2 className="font-bold text-xl">Free slots</h2>
          {!loading && !loadError && (
            <span className="text-sm text-neutral-400 font-sans">
              {freeCount} open
            </span>
          )}
        </div>

        {loading && <p className="mt-3 text-neutral-400">Loading...</p>}
        {loadError && <p className="mt-3 text-red-300">{loadError}</p>}
        {!loading && !loadError && slots.length === 0 && (
          <p className="mt-3 text-neutral-400 font-sans">
            No slots up yet. Check back soon!
          </p>
        )}

        <div className="mt-4 flex flex-col gap-y-5">
          {days.map(({ day, label, slots: daySlots }) => (
            <div key={day}>
              <h3 className="text-sm uppercase tracking-wide text-neutral-400">
                {label}
              </h3>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {daySlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={slot.taken}
                    onClick={() => {
                      setSelected(slot);
                      setBooked(null);
                    }}
                    className={classNames(
                      "rounded-xl border-2 px-3 py-2.5 text-left transition-colors",
                      slot.taken
                        ? "border-neutral-800 bg-neutral-900/40 text-neutral-600 cursor-not-allowed"
                        : selected?.id === slot.id
                          ? "border-cyan-300 bg-cyan-950/60 text-white"
                          : "border-neutral-700 bg-neutral-950/50 hover:border-cyan-300/70"
                    )}
                  >
                    <span className="block">
                      {formatPerthRange(slot.startsAt, slot.endsAt)}
                    </span>
                    <span className="block text-xs mt-0.5 font-sans">
                      {slot.taken ? "Taken" : "Free"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <BookingForm
          slot={selected}
          categories={categories}
          onCancel={() => setSelected(null)}
          onBooked={() => {
            setBooked(selected);
            setSelected(null);
            reload();
          }}
          onSlotGone={reload}
        />
      )}
    </div>
  );
}

function BookingForm({
  slot,
  categories,
  onCancel,
  onBooked,
  onSlotGone,
}: {
  slot: PublicSlot;
  categories: string[];
  onCancel: () => void;
  onBooked: () => void;
  onSlotGone: () => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState(() => localStorage.getItem(CODE_KEY) ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!category) {
      setError("Pick what kind of plan it is");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await calendarFetch("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          slotId: slot.id,
          name,
          category,
          description,
          code,
        }),
      });
      localStorage.setItem(CODE_KEY, code);
      onBooked();
    } catch (err) {
      const status = err instanceof CalendarError ? err.status : 0;
      setError((err as Error).message);
      if (status === 409 || status === 404) onSlotGone();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className={classNames(panel, "flex flex-col gap-y-4")}>
      <div>
        <h2 className="font-bold text-xl">Book this slot</h2>
        <p className="text-cyan-200 text-sm mt-1">
          {formatPerthDay(slot.startsAt)},{" "}
          {formatPerthRange(slot.startsAt, slot.endsAt)}
        </p>
      </div>

      <label className="flex flex-col gap-y-1.5">
        <span className="text-sm text-neutral-300">Your name</span>
        <input
          className={input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
          autoComplete="name"
        />
      </label>

      <fieldset className="flex flex-col gap-y-1.5">
        <legend className="text-sm text-neutral-300 mb-1.5">
          What's the vibe?
        </legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((key) => {
            const info = CATEGORY_LABELS[key] ?? { label: key, emoji: "" };
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                aria-pressed={category === key}
                className={classNames(
                  "rounded-full border-2 px-3.5 py-1.5 text-sm transition-colors",
                  category === key
                    ? "border-cyan-300 bg-cyan-950/70 text-white"
                    : "border-neutral-700 bg-neutral-950/50 text-neutral-300 hover:border-cyan-300/70"
                )}
              >
                {info.emoji} {info.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex flex-col gap-y-1.5">
        <span className="text-sm text-neutral-300">What's the plan?</span>
        <textarea
          className={classNames(input, "min-h-[6rem]")}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={500}
          required
          placeholder="Where, what, who else is coming. Remember I'm on public transport!"
        />
      </label>

      <label className="flex flex-col gap-y-1.5">
        <span className="text-sm text-neutral-300">Friend code</span>
        <input
          className={input}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
          autoComplete="off"
        />
      </label>

      {error && <p className="text-red-300 text-sm font-sans">{error}</p>}

      <div className="flex flex-row gap-x-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-cyan-300 text-black font-bold px-5 py-2.5 disabled:opacity-60"
        >
          {submitting ? "Booking..." : "Book it"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border-2 border-neutral-700 px-5 py-2.5 text-neutral-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

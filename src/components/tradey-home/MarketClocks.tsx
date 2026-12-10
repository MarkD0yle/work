import { useEffect, useState } from "react";
import { cx } from "../patterns/tokens";

/* Market clocks — live local time and trading status for each major market.
 *
 * Session hours are cash-equity hours in each market's own wall clock,
 * Monday to Friday. Public holidays and half days are not modelled.
 * Countdowns are computed on wall-clock minutes, so they can be off by an
 * hour across a daylight-saving change. */

type Session = [open: string, close: string];

type Market = {
  code: string;
  city: string;
  exchange: string;
  tz: string;
  sessions: Session[];
};

const MARKETS: Market[] = [
  { code: "SYD", city: "Sydney", exchange: "ASX", tz: "Australia/Sydney", sessions: [["10:00", "16:00"]] },
  { code: "TYO", city: "Tokyo", exchange: "TSE", tz: "Asia/Tokyo", sessions: [["09:00", "11:30"], ["12:30", "15:30"]] },
  { code: "HKG", city: "Hong Kong", exchange: "HKEX", tz: "Asia/Hong_Kong", sessions: [["09:30", "12:00"], ["13:00", "16:00"]] },
  { code: "SGP", city: "Singapore", exchange: "SGX", tz: "Asia/Singapore", sessions: [["09:00", "12:00"], ["13:00", "17:00"]] },
  { code: "BOM", city: "Mumbai", exchange: "NSE", tz: "Asia/Kolkata", sessions: [["09:15", "15:30"]] },
  { code: "DXB", city: "Dubai", exchange: "DFM", tz: "Asia/Dubai", sessions: [["10:00", "15:00"]] },
  { code: "FRA", city: "Frankfurt", exchange: "Xetra", tz: "Europe/Berlin", sessions: [["09:00", "17:30"]] },
  { code: "LDN", city: "London", exchange: "LSE", tz: "Europe/London", sessions: [["08:00", "16:30"]] },
  { code: "NYC", city: "New York", exchange: "NYSE", tz: "America/New_York", sessions: [["09:30", "16:00"]] },
  { code: "TOR", city: "Toronto", exchange: "TSX", tz: "America/Toronto", sessions: [["09:30", "16:00"]] },
  { code: "SAO", city: "São Paulo", exchange: "B3", tz: "America/Sao_Paulo", sessions: [["10:00", "17:00"]] },
];

const DAY_MIN = 24 * 60;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Wall-clock weekday (0 = Sunday) and minute-of-day in a time zone. */
function wallClock(now: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: WEEKDAYS.indexOf(get("weekday")), minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

type Status = { state: "open" | "break" | "closed"; minutesToNext: number; nextLabel: "closes" | "reopens" | "opens" };

function marketStatus(m: Market, now: Date): Status {
  const { day, minute } = wallClock(now, m.tz);
  const ranges = m.sessions.map(([o, c]) => [toMin(o), toMin(c)] as const);
  const isWeekday = (d: number) => d >= 1 && d <= 5;

  if (isWeekday(day)) {
    const inSession = ranges.find(([o, c]) => minute >= o && minute < c);
    if (inSession) return { state: "open", minutesToNext: inSession[1] - minute, nextLabel: "closes" };
    const later = ranges.find(([o]) => o > minute);
    if (later && minute > ranges[0][0]) return { state: "break", minutesToNext: later[0] - minute, nextLabel: "reopens" };
    if (later) return { state: "closed", minutesToNext: later[0] - minute, nextLabel: "opens" };
  }
  // Next weekday's first session.
  for (let ahead = 1; ahead <= 7; ahead++) {
    if (isWeekday((day + ahead) % 7)) {
      return { state: "closed", minutesToNext: ahead * DAY_MIN - minute + ranges[0][0], nextLabel: "opens" };
    }
  }
  return { state: "closed", minutesToNext: 0, nextLabel: "opens" };
}

const fmtIn = (mins: number) => {
  if (mins >= DAY_MIN) return `${Math.floor(mins / DAY_MIN)}d ${Math.floor((mins % DAY_MIN) / 60)}h`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
};

const fmtTime = (now: Date, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);

/** Short UTC offset label, e.g. "GMT+9". */
const fmtOffset = (now: Date, tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "short" }).formatToParts(now).find((p) => p.type === "timeZoneName")?.value ?? "";

const STATE_STYLE: Record<Status["state"], { dot: string; text: string; label: string }> = {
  open: { dot: "bg-emerald-500", text: "text-emerald-700", label: "Open" },
  break: { dot: "bg-amber-400", text: "text-amber-700", label: "Lunch" },
  closed: { dot: "bg-neutral-300", text: "text-neutral-500", label: "Closed" },
};

function useNow(stepMs = 15_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), stepMs);
    return () => window.clearInterval(id);
  }, [stepMs]);
  return now;
}

/** Slim strip of market clocks. `homeTz` marks the user's own market. */
export function MarketClocks({ homeTz }: { homeTz: string }) {
  const now = useNow();
  const openCount = MARKETS.filter((m) => marketStatus(m, now).state === "open").length;

  return (
    <section aria-label="Market hours" className="relative z-10 shrink-0 border-b border-neutral-900/5 bg-white/60 backdrop-blur-xl">
      <div className="flex items-stretch gap-0 overflow-x-auto pr-6 pl-36 [scrollbar-width:none]">
        <div className="flex shrink-0 items-center gap-1.5 py-2 pr-4 text-[11px] text-neutral-500">
          <span className="font-semibold text-neutral-900">Markets</span>
          <span className="tabular-nums">
            {openCount} of {MARKETS.length} open
          </span>
        </div>
        <ul className="flex items-stretch">
          {MARKETS.map((m) => {
            const s = marketStatus(m, now);
            const st = STATE_STYLE[s.state];
            const home = m.tz === homeTz;
            const hours = m.sessions.map(([o, c]) => `${o}–${c}`).join(", ");
            return (
              <li
                key={m.code}
                title={`${m.city} · ${m.exchange} · ${fmtOffset(now, m.tz)}\nTrading hours ${hours} local, Mon–Fri\n${st.label}, ${s.nextLabel} in ${fmtIn(s.minutesToNext)}`}
                className={cx("flex shrink-0 items-center gap-2 border-l border-neutral-900/5 px-3 py-1.5", home && "bg-sky-50/80")}
              >
                <span aria-hidden className={cx("h-1.5 w-1.5 shrink-0 rounded-full", st.dot)} />
                <div className="leading-tight">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-semibold tracking-wide text-neutral-900">{m.code}</span>
                    <span className="text-[12px] font-medium text-neutral-700 tabular-nums">{fmtTime(now, m.tz)}</span>
                    {home && <span className="text-[10px] font-medium text-sky-700">You</span>}
                  </div>
                  <div className={cx("text-[10px] whitespace-nowrap tabular-nums", st.text)}>
                    <span className="sr-only">{m.city}: </span>
                    {st.label} · {s.nextLabel} {fmtIn(s.minutesToNext)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

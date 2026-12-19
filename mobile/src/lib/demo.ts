// Demo mode: bundled sample data used ONLY when the SeatSaver server can't be reached (or the user turns it
// on in Settings). Every screen shows a "Demo data" label while this is active. It follows the same rules as
// the server (final/FACTS.md): 120 min check-in, +60 min extension, 10 min booking hold, +10 points for leaving
// on time, tip formula example 10 + 1 + 2 = 13%.
import { ApiError, type Backend, type CallOpts } from "./api";
import type { Availability, CheckoutBody, DutyLog, Me, Order, Session, Summary, Table, TipInfo, TipsOverview, WaiterCard, WaiterMe } from "./types";

const MIN = 60_000;
const iso = (ms: number) => new Date(ms).toISOString();

const LAYOUT: Omit<Table, "state" | "people" | "objects" | "session" | "reserved_until" | "reserved_mine" | "predicted_free_at">[] = [
  { id: "T1", name: "Window 1", seats: 2, features: ["window", "outlet"], map: { x: 8, y: 10, w: 38, h: 30 } },
  { id: "T2", name: "Window 2", seats: 2, features: ["window"], map: { x: 54, y: 10, w: 38, h: 30 } },
  { id: "T3", name: "Quiet corner", seats: 4, features: ["quiet", "outlet"], map: { x: 8, y: 56, w: 38, h: 34 } },
  { id: "T4", name: "Group table", seats: 4, features: ["group"], map: { x: 54, y: 56, w: 38, h: 34 } },
];

// A short loop of camera states so the demo map visibly changes, like the fake camera does.
const SCRIPT: Record<string, string[]> = {
  T1: ["occupied", "occupied", "away", "away", "occupied", "occupied"],
  T2: ["free", "free", "occupied", "occupied", "occupied", "free"],
  T3: ["away", "abandoned", "free", "free", "occupied", "away"],
  T4: ["free", "free", "free", "occupied", "occupied", "occupied"],
};

const DUTIES: Record<string, string> = {
  1: "Serve water", 2: "Take order", 3: "Serve food / drinks", 4: "Refill drink", 5: "Clear plates",
  6: "Clean / reset table", 7: "Bring bill / payment", 8: "Special request", 9: "Fix a problem / complaint",
};

const ITEMS: Record<string, string> = { drink: "Drink", pastry: "Pastry", snack: "Snack" };

export class DemoBackend implements Backend {
  readonly kind = "demo" as const;
  private start = Date.now();
  private points = 40;
  private streak = 3;
  private ledger: Me["recent_points"] = [
    { delta: 10, reason: "Left on time", created_at: iso(Date.now() - 26 * 60 * MIN) },
    { delta: 15, reason: "Left on time · after a reminder", created_at: iso(Date.now() - 50 * 60 * MIN) },
    { delta: 15, reason: "Left on time · after a reminder", created_at: iso(Date.now() - 74 * 60 * MIN) },
  ];
  private session: Session | null = null;
  private ended: Session | null = null;
  private checkedOut = new Set<number>();
  private bookings: Me["bookings"] = [];
  private nextId = 100;
  private name = "Amy";

  private orders: Order[] = [
    { id: 12, table_id: "T4", status: "placed", created_at: iso(Date.now() - 3 * MIN), total_twd: 240,
      items: [{ name: "Latte", quantity: 2, unit_price_twd: 120 }] },
    { id: 11, table_id: "T1", status: "preparing", created_at: iso(Date.now() - 9 * MIN), total_twd: 170,
      items: [{ name: "Tea", quantity: 1, unit_price_twd: 90 }, { name: "Cake", quantity: 1, unit_price_twd: 80 }] },
  ];
  private logs: DutyLog[] = [
    this.log("T1", [1, 2, 3], "confirmed", 14), this.log("T4", [4], "flagged", 31),
  ];
  private guests = [{ id: 1, table_id: "T4", party_size: 3, started_at: iso(Date.now() - 41 * MIN), ends_at: iso(Date.now() + 79 * MIN), extended_count: 0, ended_at: null }];

  private log(table: string, duties: number[], status: string, ago = 0): DutyLog {
    return { id: ++this.nextId, table_id: table, duties, duty_names: duties.map((d) => DUTIES[d]), status, logged_at: iso(Date.now() - ago * MIN), waiter_name: "Mei" };
  }

  // The staff and admin endpoints, with sample answers in the same shape as the server's.
  async call<T>(path: string, opts: CallOpts = {}): Promise<T> {
    return this.answer(path, opts) as T;
  }
  private answer(path: string, { body }: CallOpts): unknown {
    const b = (body || {}) as any;
    const active = [...this.guests, ...(this.session ? [this.session] : [])];
    const card: WaiterCard = {
      tables: 2, confirmed_visits: 5, logs: this.logs.length, flagged: this.logs.filter((l) => l.status === "flagged").length, first_visit_avg_min: 1.8,
      suggested_avg_pct: 12.5, left_avg_pct: 12, tips_twd: 126, stars_avg: 4.8, reviews: 4,
      comments: [{ stars: 5, tags: ["Friendly", "Fast"], comment: null }],
    };
    if (path.endsWith("/login")) return { token: "demo" };
    if (path === "/api/waiter/me") {
      const me: WaiterMe = {
        waiter: { id: 1, name: "Mei" }, duties: DUTIES, tables: this.build(), recent_logs: [...this.logs].sort((x, y) => y.logged_at.localeCompare(x.logged_at)),
        to_log: this.logs.some((l) => l.table_id === "T4" && l.status !== "flagged") ? [] : [{ table_id: "T4", minutes: 41 }],
        card, tips_all_time_twd: 486, tips_by_table: [{ table_id: "T1", tip_twd: 312 }, { table_id: "T3", tip_twd: 174 }], camera: { active: true },
      };
      return me;
    }
    if (path === "/api/waiter/logs") {
      const l = this.log(b.table_id, b.duties, "confirmed");
      this.logs.push(l);
      return l;
    }
    if (path === "/api/admin/summary") {
      const sum: Summary = {
        camera: { known: true, online: true, fake: true }, tables: this.build(), active_sessions: active,
        recent_events: [
          { id: 3, table_id: "T1", prev_state: "occupied", state: "away", received_at: iso(Date.now() - 2 * MIN) },
          { id: 2, table_id: "T4", prev_state: "free", state: "occupied", received_at: iso(Date.now() - 41 * MIN) },
        ],
      };
      return sum;
    }
    if (path === "/api/staff/orders") return { orders: this.orders.map((o) => ({ ...o })) };
    if (path === "/api/staff/tips") {
      const o: TipsOverview = {
        tables: active.map((s) => ({ table_id: s.table_id, served: true, suggested_pct: 13, started_at: s.started_at, served_by: [{ name: "Mei" }], reasons: ["+1% extra effort", "+2% quick first visit"], confirmed_visits: 3 })),
        waiters: [{ id: 1, name: "Mei", ...card }], flagged: this.logs.filter((l) => l.status === "flagged"),
        recent_checkouts: [{ id: 1, created_at: iso(Date.now() - 55 * MIN), table_id: "T1", served_by: "Mei", suggested_pct: 13, tip_twd: 42, tip_pct: 13, stars: 5 }],
        rules: { base: 10, per_extra: 1, max_extra: 5, quick: 2, slow: -2, quick_min: 3, slow_min: 10, min: 5, max: 20 },
      };
      return o;
    }
    const m = path.match(/^\/api\/staff\/(orders|sessions|tips\/logs)\/(\d+)\/(\w+)$/);
    if (m?.[1] === "orders") this.orders = this.orders.map((o) => (o.id === Number(m[2]) ? { ...o, status: b.status } : o));
    if (m?.[1] === "sessions") {
      this.guests = this.guests.filter((g) => g.id !== Number(m[2]));
      if (this.session?.id === Number(m[2])) void this.leave();
    }
    if (m?.[1] === "tips/logs") this.logs = this.logs.map((l) => (l.id === Number(m[2]) ? { ...l, status: m[3] === "count" ? "counted" : "dismissed" } : l));
    return {};
  }

  async health() {
    return true;
  }

  private step() {
    return Math.floor((Date.now() - this.start) / 6000) % 6;
  }

  private build(): Table[] {
    const k = this.step();
    return LAYOUT.map((l) => {
      let state = SCRIPT[l.id][k];
      const mine = this.session && this.session.table_id === l.id;
      const booked = this.bookings.find((b) => b.table_id === l.id);
      if (mine) state = "occupied";
      else if (booked) state = "reserved";
      const busy = state !== "free";
      return {
        ...l,
        state,
        people: state === "occupied" ? 2 : 0,
        objects: state === "away" || (state === "abandoned" && l.id === "T3"),
        session: mine ? { mine: true, ends_at: this.session!.ends_at } : null,
        reserved_until: booked ? booked.hold_until : null,
        reserved_mine: !!booked,
        predicted_free_at: busy && !booked ? iso(Date.now() + (l.id === "T1" ? 12 : 35) * MIN) : null,
      };
    });
  }

  async tables() {
    return { tables: this.build(), camera: { known: true, online: true, fake: true } };
  }
  async login(email: string) {
    this.name = email.split("@")[0] || "Amy";
    return { token: "demo", name: this.name };
  }
  async signup(_email: string, _password: string, name: string) {
    this.name = name || "Amy";
    return { token: "demo", name: this.name };
  }
  async me(): Promise<Me> {
    const nextReward = [30, 60, 100].find((p) => p > this.points);
    return {
      customer: { id: 1, name: this.name, contact: "demo@example.com" },
      points: this.points,
      streak: this.streak,
      fair_share: { streak: this.streak, booking_days_ahead: this.streak >= 5 ? 7 : 2, hold_minutes: 10, trusted: false },
      active_session: this.session,
      bookings: this.bookings,
      recent_points: this.ledger.slice(0, 10),
      next_reward: nextReward ? { points: nextReward, name: { 30: "NT$30 off", 60: "Free pastry", 100: "Free drink" }[nextReward]! } : null,
      tip_pending: this.ended && !this.checkedOut.has(this.ended.id)
        ? { id: this.ended.id, table_id: this.ended.table_id, ended_at: this.ended.ended_at! } : null,
    };
  }
  async checkin(tableId: string, party: number) {
    const t = LAYOUT.find((x) => x.id === tableId.toUpperCase());
    if (!t) throw new ApiError("Unknown table. Scan the QR code on your table.", 404);
    if (this.session) throw new ApiError(`You're checked in at ${this.session.table_id}. Leave that table first.`, 409);
    const now = Date.now();
    this.bookings = this.bookings.filter((b) => b.table_id !== t.id);
    this.session = {
      id: ++this.nextId, table_id: t.id, party_size: party, started_at: iso(now),
      ends_at: iso(now + 120 * MIN), extended_count: 0, ended_at: null,
    };
    return this.session;
  }
  async extend(_id: number, item: string) {
    if (!this.session) throw new ApiError("You're not checked in.", 404);
    this.session = {
      ...this.session,
      ends_at: iso(new Date(this.session.ends_at).getTime() + 60 * MIN),
      extended_count: this.session.extended_count + 1,
    };
    void ITEMS[item];
    return this.session;
  }
  async leave() {
    if (!this.session) throw new ApiError("You're not checked in.", 404);
    this.ended = { ...this.session, ended_at: iso(Date.now()) };
    this.session = null;
    this.points += 10;
    this.streak += 1;
    this.ledger.unshift({ delta: 10, reason: "Left on time", created_at: iso(Date.now()) });
    return { session_id: this.ended.id, fair: true, earned: [{ reason: "Left on time", points: 10 }], total: 10 };
  }
  async availability(party: number): Promise<Availability> {
    const tables = this.build().map((t) => {
      const fits = t.seats >= party;
      const available = fits && (t.state === "free" || (!!t.predicted_free_at && t.state !== "reserved"));
      const label = !fits ? "Too small" : t.state === "free" ? "Free now"
        : t.state === "reserved" ? "Booked" : t.predicted_free_at ? `Free soon (~${hm(t.predicted_free_at)})` : "In use";
      return { ...t, available, label, reason_code: t.state === "reserved" ? "booked" : t.state === "free" ? "free" : "free_soon" };
    });
    const recommended = tables.filter((t) => t.available).sort((a, b) => (a.state === "free" ? -1 : 1) - (b.state === "free" ? -1 : 1))
      .map((t) => ({ id: t.id, name: t.name, label: t.label, reason: t.state === "free" ? `Free now · ${t.features.join(", ")}` : t.label }));
    return { tables, recommended };
  }
  async book(tableId: string, startAt: string, party: number) {
    const t = LAYOUT.find((x) => x.id === tableId)!;
    const start = Math.max(Date.now(), new Date(startAt).getTime());
    const b = { id: ++this.nextId, table_id: t.id, table_name: t.name, start_at: iso(start), hold_until: iso(start + 10 * MIN), party_size: party };
    this.bookings.push(b);
    return { hold_until: b.hold_until };
  }
  async cancelBooking(id: number) {
    this.bookings = this.bookings.filter((b) => b.id !== id);
  }
  async tip(sessionId: number): Promise<TipInfo> {
    const s = this.session && this.session.id === sessionId ? this.session : this.ended;
    if (!s) throw new ApiError("Session not found.", 404);
    return {
      session_id: s.id, table_id: s.table_id, served: true,
      served_by: [{ waiter_id: 1, name: "Mei", visits: 3, share: 1 }],
      duties: [
        { n: 1, name: "Serve water", words: "Served water", count: 1 },
        { n: 2, name: "Take order", words: "Took your order", count: 1 },
        { n: 3, name: "Serve food / drinks", words: "Served your food and drinks", count: 1 },
        { n: 4, name: "Refill drink", words: "Refilled your drink", count: 1 },
      ],
      first_visit_min: 1,
      suggested_pct: 13,
      reasons: ["+1% extra effort (1 refill drink)", "+2% quick first visit (1 min)"],
      options: [10, 13, 15],
      bill_hint_twd: 260,
      tags: ["Friendly", "Fast", "Attentive", "Slow", "Forgot something"],
      checked_out: this.checkedOut.has(s.id),
      session: { id: s.id, table_id: s.table_id, started_at: s.started_at, ended_at: s.ended_at },
    };
  }
  async checkout(sessionId: number, body: CheckoutBody) {
    let left = null;
    if (this.session && this.session.id === sessionId) left = await this.leave();
    this.checkedOut.add(sessionId);
    const pct = body.tip_pct ?? null;
    const tip = body.tip_twd ?? (pct && body.bill_twd ? Math.round((body.bill_twd * pct) / 100) : 0);
    return { checkout: { tip_twd: tip, tip_pct: pct }, left };
  }
}

function hm(s: string) {
  return new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

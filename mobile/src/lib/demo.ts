// Demo mode: bundled sample data used ONLY when the SeatSaver server can't be reached (or the user turns it
// on in Settings). Every screen shows a "Demo data" label while this is active. It follows the same rules as
// the server (final/FACTS.md): 120 min check-in, +60 min extension, 10 min booking hold, +10 points for leaving
// on time, tip formula example 10 + 1 + 2 = 13%.
import { ApiError, type Backend } from "./api";
import type { Availability, CheckoutBody, Me, Session, Table, TipInfo } from "./types";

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
      customer: { id: 1, name: this.name, contact: "amy@example.test" },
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
      served_by: [{ waiter_id: 1, name: "Mia", visits: 3, share: 1 }],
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

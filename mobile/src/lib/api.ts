// Talks to the real SeatSaver FastAPI server with the same endpoints and auth as website/app.js:
// "Authorization: Bearer <token>" from POST /api/auth/login or /api/auth/signup.
import type {
  Availability, Camera, CheckoutBody, CheckoutResult, LeaveResult, Me, Session, Table, TipInfo,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type CallOpts = { method?: string; body?: unknown; timeoutMs?: number; headers?: Record<string, string> };

export interface Backend {
  readonly kind: "live" | "demo";
  call<T>(path: string, opts?: CallOpts): Promise<T>; // used by the staff and admin screens
  health(): Promise<boolean>;
  tables(): Promise<{ tables: Table[]; camera: Camera }>;
  login(email: string, password: string): Promise<{ token: string; name: string }>;
  signup(email: string, password: string, name: string): Promise<{ token: string; name: string }>;
  me(): Promise<Me>;
  checkin(tableId: string, party: number): Promise<Session>;
  extend(sessionId: number, item: string): Promise<Session>;
  leave(sessionId: number): Promise<LeaveResult>;
  availability(party: number, at?: string): Promise<Availability>;
  book(tableId: string, startAt: string, party: number): Promise<{ hold_until: string }>;
  cancelBooking(id: number): Promise<void>;
  tip(sessionId: number): Promise<TipInfo>;
  checkout(sessionId: number, body: CheckoutBody): Promise<CheckoutResult>;
}

export function normalizeUrl(u: string): string {
  let s = u.trim().replace(/\/+$/, "");
  if (s && !/^https?:\/\//i.test(s)) s = "http://" + s;
  return s;
}

export class LiveBackend implements Backend {
  readonly kind = "live" as const;
  constructor(private base: string, private token: string | null) {}

  async call<T>(path: string, opts: CallOpts = {}): Promise<T> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 6000);
    const headers: Record<string, string> = { "Content-Type": "application/json", ...opts.headers };
    if (this.token) headers.Authorization = "Bearer " + this.token;
    try {
      const res = await fetch(this.base + path, {
        method: opts.method || "GET",
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: ctl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof data.detail === "string" ? data.detail : `Request failed (${res.status})`;
        throw new ApiError(detail, res.status);
      }
      return data as T;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError("Can't reach the SeatSaver server.", 0);
    } finally {
      clearTimeout(timer);
    }
  }

  async health() {
    try {
      const r = await this.call<{ ok: boolean }>("/api/health", { timeoutMs: 3500 });
      return !!r.ok;
    } catch {
      return false;
    }
  }
  tables() {
    return this.call<{ tables: Table[]; camera: Camera }>("/api/tables", { timeoutMs: 4000 });
  }
  async login(email: string, password: string) {
    const r = await this.call<{ token: string; customer: { name: string } }>("/api/auth/login", {
      method: "POST", body: { email, password },
    });
    return { token: r.token, name: r.customer.name };
  }
  async signup(email: string, password: string, name: string) {
    const r = await this.call<{ token: string; customer: { name: string } }>("/api/auth/signup", {
      method: "POST", body: { email, password, name },
    });
    return { token: r.token, name: r.customer.name };
  }
  me() {
    return this.call<Me>("/api/me");
  }
  async checkin(tableId: string, party: number) {
    const r = await this.call<{ session: Session }>("/api/checkin", {
      method: "POST", body: { table_id: tableId, party_size: party },
    });
    return r.session;
  }
  async extend(sessionId: number, item: string) {
    const r = await this.call<{ session: Session }>(`/api/sessions/${sessionId}/extend`, { method: "POST", body: { item } });
    return r.session;
  }
  leave(sessionId: number) {
    return this.call<LeaveResult>(`/api/sessions/${sessionId}/leave`, { method: "POST" });
  }
  availability(party: number, at?: string) {
    const q = `party=${party}` + (at ? `&at=${encodeURIComponent(at)}` : "");
    return this.call<Availability>(`/api/availability?${q}`);
  }
  async book(tableId: string, startAt: string, party: number) {
    const r = await this.call<{ booking: { hold_until: string } }>("/api/bookings", {
      method: "POST", body: { table_id: tableId, start_at: startAt, party_size: party },
    });
    return r.booking;
  }
  async cancelBooking(id: number) {
    await this.call(`/api/bookings/${id}`, { method: "DELETE" });
  }
  tip(sessionId: number) {
    return this.call<TipInfo>(`/api/sessions/${sessionId}/tip`);
  }
  checkout(sessionId: number, body: CheckoutBody) {
    return this.call<CheckoutResult>(`/api/sessions/${sessionId}/checkout`, { method: "POST", body });
  }
}

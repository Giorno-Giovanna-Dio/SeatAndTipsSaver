// Shapes returned by the FastAPI backend (backend/app/main.py, services.py, tips.py).
export type Table = {
  id: string;
  name: string;
  seats: number;
  features: string[];
  map?: { x: number; y: number; w: number; h: number };
  state: string;
  people: number;
  objects: boolean | number;
  state_since?: string;
  session: null | { mine?: boolean; ends_at?: string };
  reserved_until: string | null;
  reserved_mine: boolean;
  predicted_free_at: string | null;
};

export type Camera = { known?: boolean; online?: boolean; last_seen?: string; fake?: boolean } | null;

export type Session = {
  id: number;
  table_id: string;
  party_size: number;
  started_at: string;
  ends_at: string;
  extended_count: number;
  ended_at: string | null;
};

export type Booking = {
  id: number;
  table_id: string;
  table_name: string;
  start_at: string;
  hold_until: string;
  party_size: number;
};

export type Me = {
  customer: { id: number; name: string; contact: string };
  points: number;
  streak: number;
  fair_share: { streak: number; booking_days_ahead: number; hold_minutes: number; trusted: boolean };
  active_session: Session | null;
  bookings: Booking[];
  recent_points: { delta: number; reason: string; created_at: string }[];
  next_reward: { points: number; name: string } | null;
  tip_pending: { id: number; table_id: string; ended_at: string } | null;
};

export type AvailTable = Table & { available: boolean; label: string; reason_code: string };
export type Availability = {
  tables: AvailTable[];
  recommended: { id: string; name: string; label: string; reason: string }[];
};

export type TipInfo = {
  session_id: number;
  table_id: string;
  served: boolean;
  served_by: { waiter_id: number; name: string; visits: number; share: number }[];
  duties: { n: number; name: string; words: string; count: number }[];
  first_visit_min: number | null;
  suggested_pct: number;
  reasons: string[];
  options: number[];
  bill_hint_twd: number | null;
  tags: string[];
  checked_out: boolean;
  session: { id: number; table_id: string; started_at: string; ended_at: string | null };
};

export type LeaveResult = { session_id: number; fair: boolean; earned: { reason: string; points: number }[]; total: number };

export type CheckoutBody = {
  bill_twd?: number;
  tip_pct?: number;
  tip_twd?: number;
  stars: number | null;
  tags: string[];
  comment: string;
};

export type CheckoutResult = {
  checkout: { tip_twd: number | null; tip_pct: number | null };
  left?: LeaveResult | null;
};

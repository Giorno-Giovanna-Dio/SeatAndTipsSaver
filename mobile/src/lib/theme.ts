// Same look as the guest website (website/style.css).
export const C = {
  espresso: "#21160f",
  copper: "#a8522a",
  cream: "#ffffff",
  ink: "#21160f",
  card: "#ffffff",
  line: "#ece5df",
  muted: "#6f6158",
  soft: "#f5f1ed",
  soft2: "#ebe4dd",
  tint: "#fbeee5",
  good: "#24683a",
  goodBg: "#e2f3e6",
  warn: "#85500f",
  warnBg: "#fbeed6",
  danger: "#9a2f22",
  dangerBg: "#fbe5e1",
  free: "#2b7d42",
  occupied: "#b5623a",
  away: "#e0a93c",
  released: "#9b3b2f",
  reserved: "#5468b4",
};

// Backend state names -> words used everywhere (the backend calls "Released" "abandoned").
export const STATE_LABEL: Record<string, string> = {
  free: "Free",
  occupied: "Occupied",
  away: "Away",
  abandoned: "Released",
  reserved: "Reserved",
};

export const STATE_COLOR: Record<string, string> = {
  free: C.free,
  occupied: C.occupied,
  away: C.away,
  abandoned: C.released,
  reserved: C.reserved,
};
// Dark text on the yellow "away" colour, white on the others.
export const onState = (state: string) => (state === "away" ? "#2b1d14" : "#ffffff");

export const LEGEND = ["free", "occupied", "away", "abandoned", "reserved"];

export const radius = 16;

export const shadow = {
  shadowColor: "#21160f",
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

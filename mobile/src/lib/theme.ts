// Brand colors and state colors: final/FACTS.md (Identity).
export const C = {
  espresso: "#231812",
  copper: "#B0673A",
  cream: "#FAF6F1",
  ink: "#2B1D14",
  card: "#FFFFFF",
  line: "#EADFD3",
  muted: "#7A6A5E",
  soft: "#F2EADF",
  danger: "#9B3B2F",
  free: "#3E8E41",
  occupied: "#B5532F",
  away: "#D49A2A",
  released: "#7A4A2A",
  reserved: "#4A6FA5",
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

export const LEGEND = ["free", "occupied", "away", "abandoned", "reserved"];

export const radius = 16;

export const shadow = {
  shadowColor: "#2B1D14",
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

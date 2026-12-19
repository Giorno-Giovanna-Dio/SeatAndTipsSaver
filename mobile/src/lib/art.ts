// Icons and drawings, the same ones as the website (website/ui.js), as SVG text for react-native-svg.
import type { Table } from "@/lib/types";

export const ICON_PATHS = {
  seat: '<path d="M7 3v9h10V3M5 12h14v4H5zM7 16v5M17 16v5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16 16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>',
  star: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2L6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>',
  gear: '<path d="M10.4 4.9L10.5 2.3L13.5 2.3L13.6 4.9L15.9 5.8L17.8 4.1L19.9 6.2L18.2 8.1L19.1 10.4L21.7 10.5L21.7 13.5L19.1 13.6L18.2 15.9L19.9 17.8L17.8 19.9L15.9 18.2L13.6 19.1L13.5 21.7L10.5 21.7L10.4 19.1L8.1 18.2L6.2 19.9L4.1 17.8L5.8 15.9L4.9 13.6L2.3 13.5L2.3 10.5L4.9 10.4L5.8 8.1L4.1 6.2L6.2 4.1L8.1 5.8z"/><circle cx="12" cy="12" r="3"/>',
  pad: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" stroke-width="2.6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h1.5M6 6l9-3 1.5 3"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
  bag: '<path d="M5 8h14l-1 12.5H6zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>',
  tip: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.3c-.4-1-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2s1 1.7 2.8 2.1c1.9.4 3 .9 3 2.3 0 1.2-1.3 2.1-3 2.1-1.5 0-2.7-.6-3.1-1.7M12 6v12"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15zM10 21h4"/>',
  door: '<path d="M6 21V4.5L15 3v18M15 5h3v16M4 21h16M11.5 12h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17"/>',
  camera: '<rect x="3" y="6.5" width="18" height="13" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="m8 6.5 1.5-2.5h5L16 6.5"/>',
  test: '<path d="M9 3h6M10 3v6l-5 9.5A1.8 1.8 0 0 0 6.6 21h10.8a1.8 1.8 0 0 0 1.6-2.5L14 9V3M7.5 15h9"/>',
  nfc: '<path d="M6 8a8 8 0 0 1 0 8M10 6a12 12 0 0 1 0 12M14 4a16 16 0 0 1 0 16"/>',
  alert: '<path d="M12 3 2.5 20h19zM12 10v4.5M12 17.3h.01"/>',
} as const;
export type IconName = keyof typeof ICON_PATHS;

const FOOD: Record<string, string> = {
  coffee: '<ellipse cx="60" cy="88" rx="36" ry="7" fill="#e3d3c5"/><path d="M31 44h52v21a24 24 0 0 1-24 24h-4a24 24 0 0 1-24-24z" fill="#fff"/><path d="M83 50h7a10 10 0 0 1 0 20h-8" fill="none" stroke="#fff" stroke-width="6"/><ellipse cx="57" cy="45" rx="26" ry="8" fill="#6b3f25"/><ellipse cx="57" cy="44" rx="17" ry="4.5" fill="#c08a5e"/><path d="M48 30c-5-6 5-9 0-16M64 30c-5-6 5-9 0-16" stroke="#c9b3a2" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  tea: '<ellipse cx="60" cy="92" rx="32" ry="6" fill="#e3d3c5"/><path d="M36 28h48l-6 62H42z" fill="#fff" opacity=".9"/><path d="M39 42h42l-5 44H44z" fill="#d99a4a"/><path d="M39 42h42l-1 9H40z" fill="#e9b871"/><path d="M62 28c4-12 14-14 22-12-2 9-11 13-22 12z" fill="#5f9a68"/>',
  cake: '<ellipse cx="60" cy="90" rx="44" ry="7" fill="#e3d3c5"/><path d="M20 58 84 34l16 22v30H20z" fill="#f3cfa4"/><path d="M20 58 84 34l16 22z" fill="#fff4e6"/><path d="M20 70h80v6H20z" fill="#b34d3a"/><circle cx="70" cy="38" r="9" fill="#c8402f"/><path d="M71 30c2-6 6-7 9-7" stroke="#5f9a68" stroke-width="3" fill="none" stroke-linecap="round"/>',
  sandwich: '<ellipse cx="60" cy="90" rx="44" ry="7" fill="#e3d3c5"/><path d="M18 76c0-30 22-46 42-46s42 16 42 46z" fill="#d79b5d"/><path d="M14 70q8 10 15 0t15 0 16 0 16 0 15 0 15 0v8H14z" fill="#6fae5c"/><rect x="18" y="74" width="84" height="6" fill="#c8402f"/><rect x="16" y="79" width="88" height="11" rx="5" fill="#c98a4c"/><path d="M42 48h.1M58 41h.1M74 48h.1M50 58h.1M68 58h.1" stroke="#fbe6c8" stroke-width="5" stroke-linecap="round"/>',
};
export const foodXml = (id: string) => `<svg viewBox="0 0 120 104">${FOOD[{ drink: "tea", pastry: "cake", snack: "sandwich" }[id] || id] || FOOD.coffee}</svg>`;

const FLOOR: Record<string, [string, string]> = { free: ["#dcefdd", "#c7e2ca"], reserved: ["#dfe4f6", "#ccd4ee"], away: ["#faebc9", "#f0dba9"] };

// Top view of a table, drawn from its real data: seats, window, outlet and a laptop when items are left.
export function tableXml(t: Pick<Table, "seats" | "features" | "state" | "objects">): string {
  const [floor, line] = FLOOR[t.state] || ["#f1dfcf", "#e5cdb8"];
  const n = Math.max(1, Math.min(8, t.seats || 2)), four = n > 2, w = four ? 120 : 78, x = 160 - w / 2;
  const chair = (cx: number, cy: number) => `<rect x="${cx - 15}" y="${cy - 11}" width="30" height="22" rx="8" fill="#8a5a3a"/><rect x="${cx - 11}" y="${cy - 8}" width="22" height="16" rx="6" fill="#a87350"/>`;
  const top = Math.ceil(n / 2), bot = Math.floor(n / 2), row = (k: number, cy: number) => Array.from({ length: k }, (_, i) => chair(x + (w * (i + 1)) / (k + 1), cy)).join("");
  const f = t.features || [];
  return `<svg viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice">
    <rect width="320" height="170" fill="${floor}"/><path d="M0 57h320M0 113h320M80 0v57M220 0v57M150 57v56M40 113v57M260 113v57" stroke="${line}" stroke-width="2" fill="none"/>
    ${f.includes("window") ? '<rect x="40" width="240" height="13" fill="#a9d3ea"/><path d="M120 0v13M200 0v13" stroke="#fff" stroke-width="4"/><path d="M60 13h200l34 60H26z" fill="#fff" opacity=".35"/>' : ""}
    ${f.includes("quiet") ? '<circle cx="36" cy="42" r="20" fill="#5f9a68"/><circle cx="29" cy="36" r="11" fill="#79b282"/><circle cx="43" cy="47" r="10" fill="#4c8455"/>' : ""}
    ${row(top, 48)}${row(bot, 130)}
    <rect x="${x}" y="61" width="${w}" height="56" rx="13" fill="#6d4328"/><rect x="${x}" y="58" width="${w}" height="55" rx="13" fill="#c98b5c"/>
    <circle cx="${x + w - 20}" cy="76" r="9" fill="#fff"/><circle cx="${x + w - 20}" cy="76" r="6" fill="#6b3f25"/>
    ${t.objects ? `<rect x="${x + 10}" y="80" width="30" height="20" rx="3" fill="#3c4650"/><rect x="${x + 13}" y="83" width="24" height="13" rx="1.5" fill="#9fb6c6"/>` : ""}
    ${f.includes("outlet") ? '<rect x="280" y="76" width="22" height="22" rx="6" fill="#fff"/><path d="M287.5 83v5M294.5 83v5M291 91v2" stroke="#6d5a4e" stroke-width="2.6" stroke-linecap="round"/>' : ""}</svg>`;
}


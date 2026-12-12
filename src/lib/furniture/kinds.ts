import type { FurnitureKind, OptionDef, SlotType } from "../types";

export interface KindMeta {
  label: string;
  slots: SlotType[]; // mijoz tanlaydigan material slotlari
  options: OptionDef[];
  dims: { w: [number, number, number]; h: [number, number, number]; d: [number, number, number] };
  dimLabels: { w: string; h: string; d: string };
}

export const KINDS: Record<FurnitureKind, KindMeta> = {
  kitchen: {
    label: "Oshxona garnituri",
    slots: ["korpus", "fasad", "stoleshnitsa", "tutqich", "oyna"],
    options: [
      {
        key: "layout",
        label: "Joylashuv",
        type: "select",
        values: [
          { v: "straight", label: "To'g'ri" },
          { v: "L", label: "Burchakli (L)" },
        ],
        default: "straight",
      },
      {
        key: "l2",
        label: "Yon tomon uzunligi",
        type: "select",
        values: [
          { v: "1200", label: "1.2 m" },
          { v: "1800", label: "1.8 m" },
          { v: "2400", label: "2.4 m" },
        ],
        default: "1800",
      },
      { key: "upper", label: "Yuqori shkaflar", type: "bool", default: true },
      { key: "glass", label: "Vitrina (shisha eshik)", type: "bool", default: true },
      { key: "appliances", label: "Moyka va plita", type: "bool", default: true },
    ],
    dims: { w: [1800, 4200, 3000], h: [2000, 2600, 2200], d: [500, 650, 600] },
    dimLabels: { w: "Uzunlik", h: "Balandlik", d: "Chuqurlik" },
  },
  wardrobe: {
    label: "Shkaf",
    slots: ["korpus", "fasad", "tutqich", "oyna"],
    options: [
      {
        key: "doors",
        label: "Eshik turi",
        type: "select",
        values: [
          { v: "hinged", label: "Oddiy (petlyali)" },
          { v: "sliding", label: "Kupe (sirpanuvchi)" },
        ],
        default: "hinged",
      },
      { key: "mirror", label: "Ko'zguli eshik", type: "bool", default: true },
      { key: "antresol", label: "Antresol (tepa bo'lim)", type: "bool", default: true },
    ],
    dims: { w: [1000, 3200, 2000], h: [2000, 2800, 2400], d: [450, 650, 600] },
    dimLabels: { w: "Kenglik", h: "Balandlik", d: "Chuqurlik" },
  },
  bed: {
    label: "Karavot",
    slots: ["korpus", "mato", "matras", "oyoq", "tutqich", "fasad"],
    options: [
      { key: "nightstands", label: "Tumbochkalar (2 ta)", type: "bool", default: true },
      { key: "storage", label: "Ko'tariluvchi mexanizm", type: "bool", default: false },
    ],
    dims: { w: [900, 2000, 1600], h: [900, 1400, 1100], d: [1900, 2200, 2000] },
    dimLabels: { w: "Matras eni", h: "Bosh qism balandligi", d: "Uzunlik" },
  },
  desk: {
    label: "Ish stoli",
    slots: ["korpus", "metall", "fasad", "tutqich"],
    options: [
      { key: "pedestal", label: "Tumba (3 tortma)", type: "bool", default: true },
      { key: "shelf", label: "Ustki polka", type: "bool", default: false },
    ],
    dims: { w: [1000, 2000, 1400], h: [720, 780, 750], d: [600, 800, 700] },
    dimLabels: { w: "Uzunlik", h: "Balandlik", d: "Chuqurlik" },
  },
  shelf: {
    label: "Stellaj",
    slots: ["korpus", "fasad", "tutqich"],
    options: [
      { key: "back", label: "Orqa devor", type: "bool", default: true },
      { key: "doors", label: "Pastki eshiklar", type: "bool", default: true },
      { key: "decor", label: "Dekor buyumlar", type: "bool", default: true },
    ],
    dims: { w: [600, 2600, 1800], h: [1200, 2600, 2000], d: [250, 450, 350] },
    dimLabels: { w: "Kenglik", h: "Balandlik", d: "Chuqurlik" },
  },
  dresser: {
    label: "Komod / TV tumba",
    slots: ["korpus", "fasad", "tutqich", "oyoq"],
    options: [
      { key: "legs", label: "Oyoqchalarda", type: "bool", default: true },
      { key: "niche", label: "Ochiq nisha", type: "bool", default: false },
      { key: "tv", label: "Televizor (namuna)", type: "bool", default: false },
    ],
    dims: { w: [800, 2600, 1600], h: [450, 1100, 800], d: [350, 550, 450] },
    dimLabels: { w: "Kenglik", h: "Balandlik", d: "Chuqurlik" },
  },
  sofa: {
    label: "Divan",
    slots: ["mato", "oyoq", "korpus"],
    options: [
      { key: "corner", label: "Burchakli (shezlong)", type: "bool", default: false },
      { key: "pillows", label: "Dekor yostiqlar", type: "bool", default: true },
    ],
    dims: { w: [1600, 3400, 2400], h: [750, 1000, 850], d: [850, 1050, 950] },
    dimLabels: { w: "Uzunlik", h: "Suyanchiq balandligi", d: "Chuqurlik" },
  },
  table: {
    label: "Stol va stullar",
    slots: ["korpus", "oyoq", "mato"],
    options: [
      {
        key: "chairs",
        label: "Stullar soni",
        type: "select",
        values: [
          { v: "0", label: "Yo'q" },
          { v: "4", label: "4 ta" },
          { v: "6", label: "6 ta" },
          { v: "8", label: "8 ta" },
        ],
        default: "4",
      },
    ],
    dims: { w: [900, 2600, 1600], h: [720, 780, 750], d: [700, 1100, 900] },
    dimLabels: { w: "Uzunlik", h: "Balandlik", d: "Eni" },
  },
  vanity: {
    label: "Vanna tumbasi",
    slots: ["korpus", "fasad", "stoleshnitsa", "tutqich", "oyna"],
    options: [
      { key: "drawers", label: "Tortmali", type: "bool", default: true },
      { key: "mirror_cab", label: "Ko'zguli shkafcha", type: "bool", default: true },
    ],
    dims: { w: [600, 1600, 1000], h: [450, 900, 550], d: [400, 550, 480] },
    dimLabels: { w: "Kenglik", h: "Tumba balandligi", d: "Chuqurlik" },
  },
};

export const KIND_LIST = Object.entries(KINDS).map(([k, v]) => ({ kind: k as FurnitureKind, ...v }));

export function defaultOptions(kind: FurnitureKind, overrides?: Record<string, string | boolean>) {
  const o: Record<string, string | boolean> = {};
  for (const opt of KINDS[kind].options) o[opt.key] = opt.default;
  return { ...o, ...(overrides || {}) };
}

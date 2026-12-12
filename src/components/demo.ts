import type { PublicProduct, Selection } from "@/lib/types";

export const DEMO_PRODUCTS: PublicProduct[] = [
  { id: "k", name: "", type: "korpus", unit: "m2", sale_price: 0, color: "#6e4b32", finish: "wood", active: true },
  { id: "f", name: "", type: "fasad", unit: "m2", sale_price: 0, color: "#f2efe9", finish: "gloss", active: true },
  { id: "s", name: "", type: "stoleshnitsa", unit: "m", sale_price: 0, color: "#ece9e4", finish: "marble", active: true },
  { id: "h", name: "", type: "tutqich", unit: "dona", sale_price: 0, color: "#c9a45c", finish: "metal", active: true },
  { id: "o", name: "", type: "oyna", unit: "m2", sale_price: 0, color: "#8fa5af", finish: "glass", active: true },
  { id: "m", name: "", type: "mato", unit: "m2", sale_price: 0, color: "#2f5d50", finish: "fabric", active: true },
  { id: "l", name: "", type: "oyoq", unit: "dona", sale_price: 0, color: "#a07a50", finish: "wood", active: true },
];

export const DEMO_KITCHEN: Selection = {
  w: 3000, h: 2200, d: 600, materials: {},
  options: { layout: "L", l2: "1800", upper: true, glass: true, appliances: true },
};

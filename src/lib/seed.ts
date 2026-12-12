import "server-only";
import { db, uid, TABLES } from "./db";
import { hashPassword } from "./auth";
import { generate } from "./furniture/generate";
import { priceModel } from "./furniture/pricing";
import { defaultOptions, KINDS } from "./furniture/kinds";
import type { FurnitureKind, Product, SlotType, Template } from "./types";

type P = Omit<Product, "id" | "active"> & { key: string };

const PRODUCTS: P[] = [
  // Korpus (LDSP) — m²
  { key: "k_white", name: "LDSP Kronospan Oq", type: "korpus", unit: "m2", cost_price: 85000, sale_price: 120000, color: "#f1efea", finish: "matte" },
  { key: "k_walnut", name: "LDSP Yong'oq (Walnut)", type: "korpus", unit: "m2", cost_price: 95000, sale_price: 135000, color: "#6e4b32", finish: "wood" },
  { key: "k_oak", name: "LDSP Dub Sonoma", type: "korpus", unit: "m2", cost_price: 95000, sale_price: 135000, color: "#c9a77a", finish: "wood" },
  { key: "k_anthr", name: "LDSP Antrasit", type: "korpus", unit: "m2", cost_price: 98000, sale_price: 140000, color: "#3a3c3f", finish: "matte" },
  { key: "k_cash", name: "LDSP Kashemir", type: "korpus", unit: "m2", cost_price: 92000, sale_price: 130000, color: "#d9cfc1", finish: "matte" },
  // Fasad — m²
  { key: "f_white", name: "MDF Akril Oq glyanets", type: "fasad", unit: "m2", cost_price: 280000, sale_price: 420000, color: "#f6f5f2", finish: "gloss" },
  { key: "f_olive", name: "MDF Mat Olivka", type: "fasad", unit: "m2", cost_price: 260000, sale_price: 390000, color: "#7c8366", finish: "matte" },
  { key: "f_graph", name: "MDF Mat Grafit", type: "fasad", unit: "m2", cost_price: 260000, sale_price: 390000, color: "#36383b", finish: "matte" },
  { key: "f_walnut", name: "MDF Shpon Yong'oq", type: "fasad", unit: "m2", cost_price: 420000, sale_price: 620000, color: "#7a5034", finish: "wood" },
  { key: "f_navy", name: "MDF Mat To'q ko'k", type: "fasad", unit: "m2", cost_price: 265000, sale_price: 395000, color: "#2c445c", finish: "matte" },
  { key: "f_oak", name: "LDSP Fasad Dub", type: "fasad", unit: "m2", cost_price: 110000, sale_price: 165000, color: "#b98f64", finish: "wood" },
  { key: "f_beige", name: "MDF Mat Bej", type: "fasad", unit: "m2", cost_price: 255000, sale_price: 380000, color: "#d8c7ad", finish: "matte" },
  { key: "f_terra", name: "MDF Mat Terrakota", type: "fasad", unit: "m2", cost_price: 270000, sale_price: 400000, color: "#b0634a", finish: "matte" },
  { key: "f_sage", name: "MDF Mat Shalfey", type: "fasad", unit: "m2", cost_price: 265000, sale_price: 395000, color: "#a6b29b", finish: "matte" },
  // Stoleshnitsa — pogon metr
  { key: "s_marble", name: "Stoleshnitsa Marmar oq", type: "stoleshnitsa", unit: "m", cost_price: 350000, sale_price: 520000, color: "#ece9e4", finish: "marble" },
  { key: "s_granite", name: "Stoleshnitsa Qora granit", type: "stoleshnitsa", unit: "m", cost_price: 420000, sale_price: 620000, color: "#2a2a2c", finish: "marble" },
  { key: "s_oak", name: "Stoleshnitsa Dub massiv", type: "stoleshnitsa", unit: "m", cost_price: 280000, sale_price: 400000, color: "#a47b50", finish: "wood" },
  { key: "s_quartz", name: "Kvars Bej", type: "stoleshnitsa", unit: "m", cost_price: 900000, sale_price: 1300000, color: "#d9cdb8", finish: "marble" },
  // Tutqich — dona
  { key: "h_black", name: "Tutqich Qora mat", type: "tutqich", unit: "dona", cost_price: 18000, sale_price: 30000, color: "#1d1d1d", finish: "metal" },
  { key: "h_gold", name: "Tutqich Oltin", type: "tutqich", unit: "dona", cost_price: 25000, sale_price: 42000, color: "#c9a45c", finish: "metal" },
  { key: "h_chrome", name: "Tutqich Xrom", type: "tutqich", unit: "dona", cost_price: 15000, sale_price: 25000, color: "#d0d4d8", finish: "metal" },
  { key: "h_bronze", name: "Tutqich Bronza", type: "tutqich", unit: "dona", cost_price: 22000, sale_price: 38000, color: "#8a5a3b", finish: "metal" },
  // Oyna — m²
  { key: "g_tint", name: "Shisha tonirovka", type: "oyna", unit: "m2", cost_price: 180000, sale_price: 280000, color: "#8fa5af", finish: "glass" },
  { key: "g_mirror", name: "Ko'zgu kumush", type: "oyna", unit: "m2", cost_price: 160000, sale_price: 250000, color: "#e3e9ec", finish: "mirror" },
  { key: "g_bronze", name: "Ko'zgu bronza", type: "oyna", unit: "m2", cost_price: 220000, sale_price: 340000, color: "#b89d7b", finish: "mirror" },
  // Mato — m²
  { key: "m_beige", name: "Velyur Bej", type: "mato", unit: "m2", cost_price: 90000, sale_price: 140000, color: "#cdb89b", finish: "fabric" },
  { key: "m_emerald", name: "Velyur Zumrad", type: "mato", unit: "m2", cost_price: 95000, sale_price: 150000, color: "#2f5d50", finish: "fabric" },
  { key: "m_grey", name: "Rogojka Kulrang", type: "mato", unit: "m2", cost_price: 85000, sale_price: 130000, color: "#8b8d8f", finish: "fabric" },
  { key: "m_leather", name: "Ekokoja Jigarrang", type: "mato", unit: "m2", cost_price: 120000, sale_price: 185000, color: "#6a4630", finish: "fabric" },
  { key: "m_terra", name: "Velyur Terrakota", type: "mato", unit: "m2", cost_price: 95000, sale_price: 150000, color: "#b4674b", finish: "fabric" },
  { key: "m_boucle", name: "Bukle Sut rang", type: "mato", unit: "m2", cost_price: 130000, sale_price: 200000, color: "#ece6da", finish: "fabric" },
  { key: "m_navy", name: "Velyur To'q ko'k", type: "mato", unit: "m2", cost_price: 95000, sale_price: 150000, color: "#2d3d57", finish: "fabric" },
  // Matras — dona
  { key: "mt_comfort", name: "Ortopedik matras Comfort", type: "matras", unit: "dona", cost_price: 1200000, sale_price: 1800000, color: "#f3f1ec", finish: "fabric" },
  { key: "mt_premium", name: "Matras Premium Memory", type: "matras", unit: "dona", cost_price: 2200000, sale_price: 3200000, color: "#e9e4da", finish: "fabric" },
  // Oyoq — dona
  { key: "l_black", name: "Oyoq Qora metall", type: "oyoq", unit: "dona", cost_price: 25000, sale_price: 40000, color: "#1e1e1e", finish: "metal" },
  { key: "l_gold", name: "Oyoq Oltin", type: "oyoq", unit: "dona", cost_price: 35000, sale_price: 55000, color: "#c8a25a", finish: "metal" },
  { key: "l_oak", name: "Oyoq Yog'och dub", type: "oyoq", unit: "dona", cost_price: 30000, sale_price: 48000, color: "#a07a50", finish: "wood" },
  { key: "l_chrome", name: "Oyoq Xrom", type: "oyoq", unit: "dona", cost_price: 25000, sale_price: 40000, color: "#cfd3d6", finish: "metal" },
  // Metall karkas — p/m
  { key: "mt_black", name: "Metall profil Qora 40x40", type: "metall", unit: "m", cost_price: 45000, sale_price: 70000, color: "#1f1f1f", finish: "metal" },
  { key: "mt_white", name: "Metall profil Oq 40x40", type: "metall", unit: "m", cost_price: 45000, sale_price: 70000, color: "#eeeeee", finish: "metal" },
  { key: "mt_gold", name: "Metall profil Oltin", type: "metall", unit: "m", cost_price: 70000, sale_price: 110000, color: "#c9a45c", finish: "metal" },
  // Furnitura
  { key: "pt_blum", name: "Petlya Blum (yumshoq yopilish)", type: "petlya", unit: "dona", cost_price: 22000, sale_price: 35000, color: "#c0c0c0", finish: "metal" },
  { key: "pt_basic", name: "Petlya oddiy", type: "petlya", unit: "dona", cost_price: 8000, sale_price: 14000, color: "#c0c0c0", finish: "metal" },
  { key: "r_blum", name: "Yo'naltiruvchi Blum Tandembox", type: "rels", unit: "dona", cost_price: 180000, sale_price: 260000, color: "#c0c0c0", finish: "metal" },
  { key: "r_ball", name: "Sharikli yo'naltiruvchi", type: "rels", unit: "dona", cost_price: 45000, sale_price: 70000, color: "#c0c0c0", finish: "metal" },
];

const CATEGORIES = [
  { key: "kitchen", name: "Oshxona mebeli", slug: "oshxona", icon: "chef", color: "#c58b5c", description: "Oshxona garniturlari, ovqat stollari" },
  { key: "bedroom", name: "Yotoqxona mebeli", slug: "yotoqxona", icon: "bed", color: "#8c7a6b", description: "Karavot, shkaf, komod va tumbochkalar" },
  { key: "living", name: "Mehmonxona", slug: "mehmonxona", icon: "sofa", color: "#6f8a73", description: "Divanlar, TV tumbalar, stellajlar" },
  { key: "office", name: "Ofis mebellari", slug: "ofis", icon: "briefcase", color: "#4f6a8a", description: "Ish stollari, stellaj va shkaflar" },
  { key: "kids", name: "Bolalar xonasi", slug: "bolalar", icon: "baby", color: "#d29a5a", description: "Bolalar karavoti, stol va shkaflari" },
  { key: "wardrobe", name: "Shkaf va kupe", slug: "shkaf", icon: "wardrobe", color: "#7b6a8c", description: "Kupe shkaflar, garderoblar" },
  { key: "bath", name: "Vanna xonasi", slug: "vanna", icon: "bath", color: "#5f8f99", description: "Vanna tumbalari va ko'zguli shkafchalar" },
  { key: "hall", name: "Dahliz", slug: "dahliz", icon: "door", color: "#9a7b5a", description: "Dahliz shkaflari va poyabzal tumbalari" },
];

interface T {
  cat: string;
  name: string;
  kind: FurnitureKind;
  description: string;
  base: number;
  dims?: { w?: [number, number, number]; h?: [number, number, number]; d?: [number, number, number] };
  defaults: Partial<Record<SlotType, string>>;
  opts?: Record<string, string | boolean>;
  popular?: boolean;
}

const TEMPLATES: T[] = [
  { cat: "kitchen", name: "Modern oshxona", kind: "kitchen", description: "Oq glyanets fasadlar, marmar stoleshnitsa va yong'oq korpus — zamonaviy klassika.", base: 2500000, defaults: { korpus: "k_walnut", fasad: "f_white", stoleshnitsa: "s_marble", tutqich: "h_black", oyna: "g_tint" }, popular: true },
  { cat: "kitchen", name: "Skandinav L-oshxona", kind: "kitchen", description: "Burchakli joylashuv, olivka rang fasadlar va dub stoleshnitsa.", base: 3200000, defaults: { korpus: "k_oak", fasad: "f_olive", stoleshnitsa: "s_oak", tutqich: "h_gold", oyna: "g_tint" }, opts: { layout: "L" }, popular: true },
  { cat: "kitchen", name: "Loft oshxona", kind: "kitchen", description: "Grafit fasadlar va qora granit — qat'iy loft uslubi.", base: 2700000, defaults: { korpus: "k_anthr", fasad: "f_graph", stoleshnitsa: "s_granite", tutqich: "h_bronze", oyna: "g_tint" }, opts: { glass: false } },
  { cat: "kitchen", name: "Ovqatlanish stoli va stullar", kind: "table", description: "Oilaviy dasturxon uchun mustahkam stol va yumshoq stullar.", base: 400000, defaults: { korpus: "k_oak", oyoq: "l_black", mato: "m_beige" } },
  { cat: "bedroom", name: "Yumshoq karavot Milano", kind: "bed", description: "Yumshoq bosh qismli karavot, ortopedik matras va tumbochkalar.", base: 600000, defaults: { korpus: "k_walnut", mato: "m_beige", matras: "mt_comfort", oyoq: "l_gold", tutqich: "h_gold", fasad: "f_walnut" }, popular: true },
  { cat: "bedroom", name: "Klassik shkaf 4 eshikli", kind: "wardrobe", description: "Ko'zguli eshik va antresolli keng shkaf.", base: 1200000, dims: { w: [1200, 3200, 2000] }, defaults: { korpus: "k_white", fasad: "f_beige", tutqich: "h_gold", oyna: "g_mirror" } },
  { cat: "bedroom", name: "Komod Lino", kind: "dresser", description: "Oltin oyoqchalardagi tortmali komod.", base: 350000, dims: { w: [800, 2000, 1200], h: [600, 1100, 850] }, defaults: { korpus: "k_white", fasad: "f_sage", tutqich: "h_gold", oyoq: "l_gold" } },
  { cat: "living", name: "Divan Oslo", kind: "sofa", description: "Ixcham va qulay 3 o'rinli divan.", base: 900000, defaults: { mato: "m_emerald", oyoq: "l_oak", korpus: "k_oak" }, popular: true },
  { cat: "living", name: "Burchakli divan Verona", kind: "sofa", description: "Shezlongli keng burchakli divan.", base: 1300000, dims: { w: [2200, 3400, 2800] }, defaults: { mato: "m_boucle", oyoq: "l_black", korpus: "k_oak" }, opts: { corner: true } },
  { cat: "living", name: "TV tumba Line", kind: "dresser", description: "Past va uzun TV tumba, ochiq nishali.", base: 350000, dims: { w: [1200, 2600, 1800], h: [400, 700, 500] }, defaults: { korpus: "k_walnut", fasad: "f_walnut", tutqich: "h_black", oyoq: "l_black" }, opts: { niche: true, tv: true } },
  { cat: "living", name: "Stellaj Nordic", kind: "shelf", description: "Kitoblar va dekor uchun ochiq stellaj.", base: 300000, defaults: { korpus: "k_oak", fasad: "f_white", tutqich: "h_black" } },
  { cat: "office", name: "Ofis stoli Pro", kind: "desk", description: "Metall karkasli, tortmali tumbali ish stoli.", base: 300000, defaults: { korpus: "k_oak", metall: "mt_black", fasad: "f_graph", tutqich: "h_black" }, popular: true },
  { cat: "office", name: "Rahbar stoli", kind: "desk", description: "Keng va salobatli rahbar stoli.", base: 500000, dims: { w: [1400, 2000, 1800], d: [700, 900, 800] }, defaults: { korpus: "k_walnut", metall: "mt_gold", fasad: "f_walnut", tutqich: "h_gold" }, opts: { shelf: false } },
  { cat: "office", name: "Hujjatlar stellaji", kind: "shelf", description: "Papkalar uchun yopiq pastki qismli stellaj.", base: 300000, defaults: { korpus: "k_anthr", fasad: "f_graph", tutqich: "h_chrome" }, opts: { decor: false } },
  { cat: "office", name: "Ofis shkafi", kind: "wardrobe", description: "Kiyim va hujjatlar uchun shkaf.", base: 900000, dims: { w: [1000, 2400, 1200] }, defaults: { korpus: "k_anthr", fasad: "f_graph", tutqich: "h_chrome", oyna: "g_mirror" }, opts: { mirror: false, antresol: false } },
  { cat: "kids", name: "Bolalar karavoti", kind: "bed", description: "Bir kishilik yumshoq karavot.", base: 450000, dims: { w: [800, 1200, 900], h: [700, 1100, 900] }, defaults: { korpus: "k_white", mato: "m_navy", matras: "mt_comfort", oyoq: "l_oak", tutqich: "h_chrome", fasad: "f_white" }, opts: { nightstands: false } },
  { cat: "kids", name: "O'quvchi stoli", kind: "desk", description: "Polkali kichik ish stoli.", base: 250000, dims: { w: [900, 1400, 1100], d: [550, 700, 600] }, defaults: { korpus: "k_white", metall: "mt_white", fasad: "f_terra", tutqich: "h_chrome" }, opts: { shelf: true } },
  { cat: "kids", name: "Bolalar shkafi", kind: "wardrobe", description: "Rangli eshikli bolalar shkafi.", base: 800000, dims: { w: [800, 2000, 1200], h: [1800, 2400, 2000] }, defaults: { korpus: "k_white", fasad: "f_terra", tutqich: "h_chrome", oyna: "g_mirror" }, opts: { mirror: false } },
  { cat: "wardrobe", name: "Kupe shkaf 3 eshikli", kind: "wardrobe", description: "Sirpanuvchi eshikli, ko'zguli kupe shkaf.", base: 1400000, dims: { w: [1800, 3200, 2400] }, defaults: { korpus: "k_cash", fasad: "f_oak", tutqich: "h_chrome", oyna: "g_bronze" }, opts: { doors: "sliding", antresol: false }, popular: true },
  { cat: "wardrobe", name: "Garderob shkafi", kind: "wardrobe", description: "Ko'p eshikli katta garderob.", base: 1600000, dims: { w: [2000, 3200, 2800] }, defaults: { korpus: "k_white", fasad: "f_white", tutqich: "h_gold", oyna: "g_mirror" } },
  { cat: "bath", name: "Vanna tumbasi Aqua", kind: "vanity", description: "Osma tumba, ko'zguli shkafcha bilan.", base: 400000, defaults: { korpus: "k_white", fasad: "f_white", stoleshnitsa: "s_marble", tutqich: "h_chrome", oyna: "g_mirror" } },
  { cat: "bath", name: "Vanna tumbasi Wood", kind: "vanity", description: "Yog'och teksturali eshikli tumba va dumaloq ko'zgu.", base: 380000, defaults: { korpus: "k_oak", fasad: "f_oak", stoleshnitsa: "s_quartz", tutqich: "h_black", oyna: "g_mirror" }, opts: { drawers: false, mirror_cab: false } },
  { cat: "hall", name: "Dahliz shkafi", kind: "wardrobe", description: "Tor va sig'imli dahliz shkafi.", base: 900000, dims: { w: [800, 2000, 1200], d: [350, 500, 400] }, defaults: { korpus: "k_cash", fasad: "f_beige", tutqich: "h_black", oyna: "g_mirror" } },
  { cat: "hall", name: "Poyabzal tumbasi", kind: "dresser", description: "Poyabzal uchun past tumba.", base: 250000, dims: { w: [600, 1600, 1000], h: [450, 900, 600], d: [300, 450, 350] }, defaults: { korpus: "k_oak", fasad: "f_oak", tutqich: "h_black", oyoq: "l_black" } },
];

const SERVICES = [
  { name: "Mebel yig'ish", description: "Yangi yoki ko'chirilgan mebelni yig'ib berish", price_from: 150000, icon: "wrench" },
  { name: "Eshik va petlyalarni sozlash", description: "Qiyshaygan, yopilmaydigan eshiklarni to'g'rilash", price_from: 80000, icon: "door" },
  { name: "Tortma relsini almashtirish", description: "Singan yoki tiqilib qolgan tortmalarni tuzatish", price_from: 120000, icon: "drawer" },
  { name: "Divan qoplamasini yangilash", description: "Peretyajka — eski matoni yangisiga almashtirish", price_from: 800000, icon: "sofa" },
  { name: "Oshxona fasadlarini almashtirish", description: "Eski oshxonaga yangi ko'rinish berish", price_from: 500000, icon: "chef" },
  { name: "Ko'chirish va qayta o'rnatish", description: "Mebelni qismlarga ajratish, tashish va o'rnatish", price_from: 300000, icon: "truck" },
  { name: "Usta ko'rigi (diagnostika)", description: "Usta kelib ko'radi va narxni aniq aytadi", price_from: 50000, icon: "search" },
];

const WORKERS = [
  { full_name: "Jasur Karimov", phone: "+998 90 123 45 67", role: "Usta-yig'uvchi", login: "jasur", color: "#c58b5c", bio: "12 yillik tajriba, oshxona va shkaflar bo'yicha mutaxassis." },
  { full_name: "Dilnoza Rahimova", phone: "+998 91 234 56 78", role: "Dizayner-o'lchovchi", login: "dilnoza", color: "#7b6a8c", bio: "Interyer dizayneri, 3D loyihalar va o'lchovlar." },
  { full_name: "Bekzod Tursunov", phone: "+998 93 345 67 89", role: "O'rnatuvchi", login: "bekzod", color: "#4f6a8a", bio: "Yetkazib berish va o'rnatish bo'yicha mas'ul." },
];

export async function seedCatalog() {
  const pid: Record<string, string> = {};
  const products = PRODUCTS.map(({ key, ...p }) => {
    const id = uid();
    pid[key] = id;
    return { id, ...p, active: true, stock: 100 };
  });
  await db.insertMany("products", products);

  const cid: Record<string, string> = {};
  await db.insertMany(
    "categories",
    CATEGORIES.map(({ key, ...c }, i) => {
      const id = uid();
      cid[key] = id;
      return { id, ...c, sort: i, visible: true };
    }),
  );

  const tpls: Template[] = TEMPLATES.map((t, i) => {
    const meta = KINDS[t.kind];
    const defaults: Partial<Record<SlotType, string>> = {};
    for (const [slot, key] of Object.entries(t.defaults)) defaults[slot as SlotType] = pid[key!];
    defaults.petlya = pid["pt_blum"];
    defaults.rels = pid["r_blum"];
    return {
      id: uid(),
      category_id: cid[t.cat],
      name: t.name,
      kind: t.kind,
      description: t.description,
      base_price: t.base,
      popular: !!t.popular,
      visible: true,
      sort: i,
      config: {
        dims: { w: t.dims?.w || meta.dims.w, h: t.dims?.h || meta.dims.h, d: t.dims?.d || meta.dims.d },
        slots: meta.slots,
        defaults,
        optionDefaults: t.opts || {},
      },
    };
  });
  await db.insertMany("templates", tpls as unknown as Record<string, unknown>[]);
  await db.insertMany("services", SERVICES.map((s, i) => ({ ...s, sort: i, visible: true })));
  return { tpls, products: products as unknown as Product[] };
}

export async function seedDemoOrders(tpls: Template[], products: Product[]) {
  const client = await db.insert<{ id: string }>("clients", {
    tg_id: -1001, first_name: "Aziza", last_name: "Demo", username: "demo_mijoz", phone: "+998 90 555 44 33",
  });
  const workers = await db.list<{ id: string }>("workers");
  const statuses = ["new", "confirmed", "in_production", "delivered"] as const;
  for (let i = 0; i < 4; i++) {
    const t = tpls[[0, 4, 7, 11][i]];
    const sel = {
      w: t.config.dims.w[2], h: t.config.dims.h[2], d: t.config.dims.d[2],
      materials: t.config.defaults, options: defaultOptions(t.kind, t.config.optionDefaults),
    };
    const model = generate(t.kind, sel);
    const pr = priceModel(model, sel, t, products);
    const st = statuses[i];
    const created = new Date(Date.now() - (9 - i * 2) * 86400000).toISOString();
    const number = await db.nextSeq("order");
    const ord = await db.insert<{ id: string }>("orders", {
      number, client_id: client.id, type: "furniture", template_id: t.id, title: t.name, config: sel,
      items: pr.lines, estimated_total: pr.total, cost_total: pr.cost,
      final_price: st === "new" ? null : Math.round(pr.total / 10000) * 10000,
      deadline: st === "new" ? null : new Date(Date.now() + (12 - i * 3) * 86400000).toISOString().slice(0, 10),
      status: st, payment_method: "cash", payment_status: st === "delivered" ? "paid" : "unpaid",
      paid_amount: st === "delivered" ? Math.round(pr.total / 10000) * 10000 : 0,
      phone: "+998 90 555 44 33", address: "Toshkent, Chilonzor 9-kvartal", note: "", worker_ids: st === "new" ? [] : [workers[0]?.id].filter(Boolean),
      stage: st === "in_production" ? "Yig'ish" : null,
      history: [{ at: created, status: "new", text: "Buyurtma qabul qilindi" }],
      created_at: created, updated_at: created,
    });
    if (st !== "new" && workers[0]) {
      const due = new Date(Date.now() + (12 - i * 3) * 86400000).toISOString().slice(0, 10);
      const taskSt = st === "delivered" ? "done" : st === "in_production" ? "doing" : "todo";
      await db.insert("tasks", { order_id: ord.id, worker_id: workers[0].id, title: `#${number} — ${t.name}`, status: taskSt, due, note: st === "confirmed" ? "Avval o'lchovga boring" : "" });
    }
  }
  await db.insert("support_messages", { client_id: client.id, sender: "client", text: "Assalomu alaykum! Oshxona uchun o'lchovchi qachon kela oladi?", read: false });
}

export async function seedWorkers() {
  await db.insertMany(
    "workers",
    WORKERS.map((w) => ({ ...w, password_hash: hashPassword("123456"), active: true })),
  );
}

let seeding: Promise<void> | null = null;
let seededOk = false;
export async function ensureSeeded() {
  if (seededOk) return;
  if (await db.getSetting<boolean>("seeded", false)) {
    seededOk = true;
    return;
  }
  if (!seeding) {
    seeding = (async () => {
      await db.setSetting("seeded", true);
      await seedWorkers();
      const { tpls, products } = await seedCatalog();
      await seedDemoOrders(tpls, products);
    })().finally(() => (seeding = null));
  }
  await seeding;
}

/** QIZIL TUGMA: katalog (mebellar, turlari, narxlar) va tanlangan boshqa ma'lumotlarni o'chirish */
export async function resetDatabase(o: { orders?: boolean; clients?: boolean; workers?: boolean; news?: boolean }) {
  const list: (typeof TABLES)[number][] = ["templates", "categories", "products", "services"];
  if (o.orders || o.clients) list.unshift("tasks", "orders");
  if (o.clients) list.unshift("support_messages", "clients");
  if (o.workers) list.push("tasks", "workers");
  if (o.news) list.push("broadcasts", "notifications");
  for (const t of [...new Set(list)]) await db.clear(t);
  if (o.orders || o.clients) await db.setSetting("seq_order", 1000);
}

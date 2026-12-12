// ============ mebel.mudin — umumiy turlar ============

export type SlotType =
  | "korpus"
  | "fasad"
  | "tutqich"
  | "stoleshnitsa"
  | "oyoq"
  | "oyna"
  | "mato"
  | "matras"
  | "metall"
  | "petlya"
  | "rels";

export type Unit = "m2" | "m" | "dona";

export type Finish =
  | "wood"
  | "matte"
  | "gloss"
  | "metal"
  | "marble"
  | "fabric"
  | "glass"
  | "mirror";

export interface Product {
  id: string;
  name: string;
  type: SlotType;
  unit: Unit;
  cost_price: number; // kelish narxi
  sale_price: number; // sotuv narxi
  color: string;
  finish: Finish;
  sku?: string | null;
  stock?: number | null;
  active: boolean;
  created_at?: string;
}

/** Mijozga ko'rinadigan mahsulot (kelish narxisiz) */
export type PublicProduct = Omit<Product, "cost_price">;

export type FurnitureKind =
  | "kitchen"
  | "wardrobe"
  | "bed"
  | "desk"
  | "shelf"
  | "dresser"
  | "sofa"
  | "table"
  | "vanity";

export interface OptionDef {
  key: string;
  label: string;
  type: "bool" | "select";
  values?: { v: string; label: string }[];
  default: string | boolean;
}

export interface TemplateConfig {
  dims: {
    w: [number, number, number]; // min, max, default (mm)
    h: [number, number, number];
    d: [number, number, number];
  };
  slots: SlotType[];
  defaults: Partial<Record<SlotType, string>>; // product id
  optionDefaults?: Record<string, string | boolean>;
}

export interface Template {
  id: string;
  category_id: string;
  name: string;
  kind: FurnitureKind;
  description: string;
  base_price: number; // ishlab chiqarish + o'rnatish xizmati
  config: TemplateConfig;
  popular: boolean;
  visible: boolean;
  sort: number;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  description: string;
  sort: number;
  visible: boolean;
  created_at?: string;
}

export interface RepairService {
  id: string;
  name: string;
  description: string;
  price_from: number;
  icon: string;
  visible: boolean;
  sort: number;
  created_at?: string;
}

export interface Client {
  id: string;
  tg_id: number;
  first_name: string;
  last_name?: string | null;
  username?: string | null;
  phone?: string | null;
  blocked?: boolean;
  created_at?: string;
}

export type OrderStatus =
  | "new"
  | "confirmed"
  | "in_production"
  | "ready"
  | "delivered"
  | "cancelled"
  | "rejected";

export interface CheckLine {
  product_id?: string | null;
  name: string;
  slot?: SlotType | "service";
  qty: number;
  unit: Unit | "xizmat";
  price: number; // sotuv narxi (birlik)
  cost?: number; // kelish narxi (faqat server/admin)
  total: number;
}

export interface OrderHistory {
  at: string;
  status: OrderStatus | "note";
  text: string;
  by?: string;
}

export interface Order {
  id: string;
  number: number;
  client_id: string;
  type: "furniture" | "repair";
  template_id?: string | null;
  service_id?: string | null;
  title: string;
  config?: Selection | null;
  items: CheckLine[];
  estimated_total: number;
  cost_total?: number;
  final_price?: number | null;
  deadline?: string | null;
  status: OrderStatus;
  payment_method?: string | null;
  payment_status?: "unpaid" | "partial" | "paid";
  paid_amount?: number;
  phone?: string | null;
  address?: string | null;
  note?: string | null;
  visit_time?: string | null;
  admin_note?: string | null;
  worker_ids: string[];
  stage?: string | null;
  history: OrderHistory[];
  preview?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Worker {
  id: string;
  full_name: string;
  phone: string;
  role: string;
  login: string;
  password_hash?: string;
  active: boolean;
  tg_chat_id?: number | null;
  color: string;
  bio?: string | null;
  salary_note?: string | null;
  created_at?: string;
}

export interface Task {
  id: string;
  order_id?: string | null;
  worker_id: string;
  title: string;
  status: "todo" | "doing" | "done";
  due?: string | null;
  note?: string | null;
  created_at?: string;
}

export interface Broadcast {
  id: string;
  kind: "news" | "ad";
  title: string;
  text: string;
  image_file_id?: string | null;
  image_url?: string | null;
  button_text?: string | null;
  button_url?: string | null;
  show_in_app: boolean;
  sent_count: number;
  failed_count: number;
  status: "draft" | "sent" | "sending";
  created_at: string;
}

export interface SupportMessage {
  id: string;
  client_id: string;
  sender: "client" | "admin";
  text: string;
  read: boolean;
  created_at: string;
}

export interface AdminNotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  link?: string | null;
  read: boolean;
  created_at: string;
}

/** Mijoz konfiguratsiyasi */
export interface Selection {
  w: number;
  h: number;
  d: number;
  materials: Partial<Record<SlotType, string>>;
  options: Record<string, string | boolean>;
}

export interface PaymentMethod {
  key: string;
  name: string;
  enabled: boolean;
  details: string; // karta raqami / izoh
  merchant_id?: string;
  service_id?: string;
}

export interface MiniAppSettings {
  brand: string;
  tagline: string;
  accent: string;
  banner_title: string;
  banner_text: string;
  banner_button: string;
  welcome_text: string;
  confirm_text: string;
  repair_title: string;
  repair_text: string;
  support_text: string;
  phone: string;
  address: string;
  working_hours: string;
  allow_browser_demo: boolean;
}

export interface BotSettings {
  token: string;
  username: string;
  name: string;
  webhook_ok: boolean;
  admin_chat_ids: number[];
  link_code: string;
}

export interface AdminAccount {
  login: string;
  password_hash: string;
}

export const SLOT_LABELS: Record<SlotType, string> = {
  korpus: "Korpus (LDSP)",
  fasad: "Fasad",
  tutqich: "Tutqich",
  stoleshnitsa: "Stoleshnitsa",
  oyoq: "Oyoqlar",
  oyna: "Oyna / ko'zgu",
  mato: "Mato / qoplama",
  matras: "Matras",
  metall: "Metall karkas",
  petlya: "Petlya (furnitura)",
  rels: "Yo'naltiruvchi (rels)",
};

export const UNIT_LABELS: Record<Unit | "xizmat", string> = {
  m2: "m²",
  m: "p/m",
  dona: "dona",
  xizmat: "xizmat",
};

export const FINISH_LABELS: Record<Finish, string> = {
  wood: "Yog'och tekstura",
  matte: "Mat",
  gloss: "Yaltiroq (glyanets)",
  metal: "Metall",
  marble: "Marmar",
  fabric: "Mato",
  glass: "Shisha",
  mirror: "Ko'zgu",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Yangi",
  confirmed: "Tasdiqlandi",
  in_production: "Tayyorlanmoqda",
  ready: "Tayyor",
  delivered: "Topshirildi",
  cancelled: "Bekor qilindi",
  rejected: "Rad etildi",
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  new: "#e0a43a",
  confirmed: "#3f8cff",
  in_production: "#9b6bff",
  ready: "#2bb673",
  delivered: "#14866d",
  cancelled: "#8a8a8a",
  rejected: "#e5484d",
};

import type { Finish, FurnitureKind, Selection, SlotType } from "../types";

/**
 * Parametrik mebel generatori.
 * Har bir mebel "run" (devor bo'ylab qator) larda lokal koordinatalarda quriladi:
 *  x — qator bo'ylab (0..L), y — poldan yuqoriga, z — devordan xona tomonga.
 * Barcha o'lchamlar metrda.
 */
export interface Part {
  id: string;
  run: number;
  slot: SlotType | null; // null => dekor (narxlanmaydi)
  color?: string;
  finish?: Finish;
  pos: [number, number, number];
  size: [number, number, number];
  shape?: "box" | "round" | "cyl";
  area?: number;
  length?: number;
  door?: "L" | "R" | "T";
  drawer?: number;
  slide?: number;
  parent?: string;
  label?: string;
}

export interface Run {
  x: number;
  z: number;
  rot: number;
}

export interface Model {
  parts: Part[];
  runs: Run[];
  hardware: { petlya: number; rels: number };
  bounds: { min: [number, number, number]; max: [number, number, number] };
  wallLeft: boolean; // chap devorga taqalganmi
}

class Builder {
  parts: Part[] = [];
  runs: Run[] = [{ x: 0, z: 0, rot: 0 }];
  hardware = { petlya: 0, rels: 0 };
  private n = 0;
  run = 0;
  add(p: Omit<Part, "id" | "run"> & { id?: string }) {
    const id = p.id || `p${this.n++}`;
    this.parts.push({ ...p, id, run: this.run });
    return id;
  }
  door(
    x: number, y: number, z: number, w: number, h: number,
    hinge: "L" | "R" | "T", slot: SlotType = "fasad", handle = true, handlePos: "top" | "mid" | "bottom" = "mid",
  ) {
    const t = 0.018;
    const id = this.add({ slot, pos: [x, y, z + t / 2], size: [w, h, t], door: hinge });
    this.hardware.petlya += h > 1.2 ? 3 : 2;
    if (handle) {
      const hy = handlePos === "top" ? y + h / 2 - 0.08 : handlePos === "bottom" ? y - h / 2 + 0.08 : y;
      const hx = hinge === "L" ? x + w / 2 - 0.045 : hinge === "R" ? x - w / 2 + 0.045 : x;
      const hl = Math.min(0.32, Math.max(0.12, h * 0.18));
      this.add({
        slot: "tutqich", parent: id,
        pos: hinge === "T" ? [x, y - h / 2 + 0.04, z + t + 0.014] : [hx, hy, z + t + 0.014],
        size: hinge === "T" ? [Math.min(0.3, w * 0.4), 0.012, 0.022] : [0.012, hl, 0.022],
      });
    }
    return id;
  }
  drawer(x: number, y: number, z: number, w: number, h: number, depth: number, handle = true) {
    const t = 0.018;
    const id = this.add({ slot: "fasad", pos: [x, y, z + t / 2], size: [w, h, t], drawer: depth * 0.7 });
    this.hardware.rels += 1;
    if (handle) {
      this.add({
        slot: "tutqich", parent: id,
        pos: [x, y + Math.min(h / 2 - 0.05, 0.04), z + t + 0.014],
        size: [Math.min(0.32, Math.max(0.12, w * 0.35)), 0.012, 0.022],
      });
    }
    return id;
  }
  carcass(x: number, y: number, z: number, w: number, h: number, d: number, shelves = 0) {
    // ko'rinadigan korpus — bitta quti sifatida chiziladi, maydoni panellar bo'yicha hisoblanadi
    const area = 2 * h * d + 2 * w * d + shelves * w * d;
    this.add({ slot: "korpus", pos: [x, y, z], size: [w - 0.002, h, d], area });
  }
}

function rnd(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// ---------------- OSHXONA ----------------
function kitchenRun(b: Builder, L: number, H: number, D: number, opts: Record<string, string | boolean>, main: boolean) {
  const plinth = 0.1, ch = 0.72, ctT = 0.038;
  const Dc = D - 0.06;
  const n = Math.max(1, Math.round(L / 0.6));
  const mw = L / n;
  const sinkI = main ? Math.min(n - 1, Math.floor(n / 2)) : -1;
  const hobI = main ? (n > 2 ? n - 2 : -1) : -1;
  const frontZ = Dc;
  for (let i = 0; i < n; i++) {
    const cx = i * mw + mw / 2;
    b.carcass(cx, plinth + ch / 2, Dc / 2, mw, ch, Dc, 1);
    const drawers = (i === 0 && main) || i === hobI;
    if (drawers) {
      const hs = [0.18, 0.27, 0.27];
      let y = plinth + ch;
      for (const h of hs) {
        b.drawer(cx, y - h / 2, frontZ, mw - 0.004, h - 0.004, Dc);
        y -= h;
      }
    } else if (mw > 0.72) {
      b.door(cx - mw / 4, plinth + ch / 2, frontZ, mw / 2 - 0.004, ch - 0.004, "L", "fasad", true, "top");
      b.door(cx + mw / 4, plinth + ch / 2, frontZ, mw / 2 - 0.004, ch - 0.004, "R", "fasad", true, "top");
    } else {
      b.door(cx, plinth + ch / 2, frontZ, mw - 0.004, ch - 0.004, i === n - 1 ? "R" : "L", "fasad", true, "top");
    }
    if (opts.appliances && i === sinkI) {
      b.add({ slot: null, color: "#c7ccd2", finish: "metal", pos: [cx, plinth + ch + ctT + 0.001, D / 2 - 0.02], size: [Math.min(0.5, mw - 0.1), 0.004, 0.42] });
      b.add({ slot: null, color: "#d8dce1", finish: "metal", shape: "cyl", pos: [cx, plinth + ch + ctT + 0.15, 0.08], size: [0.03, 0.3, 0.03] });
      b.add({ slot: null, color: "#d8dce1", finish: "metal", pos: [cx, plinth + ch + ctT + 0.29, 0.15], size: [0.025, 0.025, 0.16] });
    }
    if (opts.appliances && i === hobI) {
      b.add({ slot: null, color: "#121212", finish: "gloss", pos: [cx, plinth + ch + ctT + 0.003, D / 2 - 0.02], size: [Math.min(0.58, mw - 0.04), 0.006, 0.5] });
      for (const [dx, dz] of [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.1], [0.13, 0.1]])
        b.add({ slot: null, color: "#3a3a3a", finish: "gloss", shape: "cyl", pos: [cx + dx, plinth + ch + ctT + 0.0065, D / 2 - 0.02 + dz], size: [0.17, 0.001, 0.17] });
    }
  }
  // plintus
  b.add({ slot: "korpus", pos: [L / 2, plinth / 2, Dc - 0.06], size: [L, plinth, 0.016] });
  // stoleshnitsa
  b.add({ slot: "stoleshnitsa", pos: [L / 2, plinth + ch + ctT / 2, D / 2], size: [L, ctT, D], length: L });
  // fartuk (dekor)
  b.add({ slot: null, color: "#efe9df", finish: "gloss", pos: [L / 2, plinth + ch + ctT + 0.3, 0.004], size: [L, 0.6, 0.008] });

  if (opts.upper) {
    const uh = 0.72, ud = 0.32;
    const yb = Math.max(1.4, H - uh);
    for (let i = 0; i < n; i++) {
      const cx = i * mw + mw / 2;
      b.carcass(cx, yb + uh / 2, ud / 2, mw, uh, ud, 1);
      const glass = opts.glass && main && i === 1;
      if (mw > 0.72) {
        b.door(cx - mw / 4, yb + uh / 2, ud, mw / 2 - 0.004, uh - 0.004, "L", glass ? "oyna" : "fasad", true, "bottom");
        b.door(cx + mw / 4, yb + uh / 2, ud, mw / 2 - 0.004, uh - 0.004, "R", glass ? "oyna" : "fasad", true, "bottom");
      } else {
        b.door(cx, yb + uh / 2, ud, mw - 0.004, uh - 0.004, i === n - 1 ? "R" : "L", glass ? "oyna" : "fasad", true, "bottom");
      }
      if (opts.appliances && i === hobI) {
        b.add({ slot: null, color: "#b9bec4", finish: "metal", pos: [cx, yb - 0.06, 0.25], size: [Math.min(0.6, mw - 0.02), 0.12, 0.5] });
      }
    }
  }
}

function genKitchen(b: Builder, s: Selection) {
  const L = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -L / 2, z: 0, rot: 0 };
  kitchenRun(b, L, H, D, s.options, true);
  if (s.options.layout === "L") {
    const L2 = Number(s.options.l2 || 1800) / 1000;
    b.runs.push({ x: -L / 2, z: D + L2, rot: Math.PI / 2 });
    b.run = 1;
    kitchenRun(b, L2, H, D, s.options, false);
    b.run = 0;
  }
}

// ---------------- SHKAF ----------------
function genWardrobe(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0, rot: 0 };
  const t = 0.018, plinth = 0.08;
  const antresol = !!s.options.antresol;
  const sliding = s.options.doors === "sliding";
  const aH = antresol ? 0.45 : 0;
  const Dc = sliding ? D - 0.1 : D - t;
  // panellar
  b.add({ slot: "korpus", pos: [t / 2, H / 2, Dc / 2], size: [t, H, Dc] });
  b.add({ slot: "korpus", pos: [W - t / 2, H / 2, Dc / 2], size: [t, H, Dc] });
  b.add({ slot: "korpus", pos: [W / 2, H - t / 2, Dc / 2], size: [W - 2 * t, t, Dc] });
  b.add({ slot: "korpus", pos: [W / 2, plinth + t / 2, Dc / 2], size: [W - 2 * t, t, Dc] });
  b.add({ slot: "korpus", pos: [W / 2, plinth / 2, Dc - 0.03], size: [W, plinth, t] });
  b.add({ slot: null, color: "#d9d2c6", finish: "matte", pos: [W / 2, H / 2, 0.003], size: [W - 0.01, H - 0.01, 0.004] });
  if (antresol) b.add({ slot: "korpus", pos: [W / 2, H - aH, Dc / 2], size: [W - 2 * t, t, Dc] });

  const sections = Math.max(1, Math.round(W / 1.0));
  const sw = (W - 2 * t) / sections;
  const bodyTop = H - aH - (antresol ? t / 2 : t);
  for (let i = 0; i < sections; i++) {
    const x0 = t + i * sw;
    if (i > 0) b.add({ slot: "korpus", pos: [x0, (plinth + bodyTop) / 2, Dc / 2], size: [t, bodyTop - plinth, Dc - 0.01] });
    const cx = x0 + sw / 2;
    if (i % 2 === 0) {
      // ilgich bo'limi
      b.add({ slot: "korpus", pos: [cx, bodyTop - 0.32, Dc / 2], size: [sw - t, t, Dc - 0.02] });
      b.add({ slot: null, color: "#cfd3d8", finish: "metal", shape: "cyl", pos: [cx, bodyTop - 0.4, Dc / 2], size: [0.025, sw - 0.04, 0.025], label: "rail" });
      for (let k = 0; k < 4; k++) {
        const c = ["#6b7f99", "#c9b49b", "#2f3a4a", "#9b5d4b"][k % 4];
        b.add({ slot: null, color: c, finish: "fabric", pos: [cx - sw / 2 + 0.12 + k * ((sw - 0.24) / 3), bodyTop - 0.85, Dc / 2], size: [0.06, 0.85, Math.min(0.45, Dc - 0.08)] });
      }
    } else {
      const rows = Math.floor((bodyTop - plinth) / 0.38);
      for (let r = 1; r < rows; r++) b.add({ slot: "korpus", pos: [cx, plinth + r * 0.38, Dc / 2], size: [sw - t, t, Dc - 0.02] });
      for (let r = 0; r < rows - 1; r++) {
        if (rnd(r + i * 7) > 0.35)
          b.add({ slot: null, color: ["#e7e1d6", "#8d99a8", "#cdb79e"][r % 3], finish: "fabric", pos: [cx, plinth + r * 0.38 + t + 0.07, Dc / 2], size: [sw * 0.7, 0.14, Dc * 0.7] });
      }
    }
  }

  if (sliding) {
    const k = W < 1.8 ? 2 : 3;
    const pw = W / k + 0.02;
    const doorH = H - plinth - 0.01;
    for (let i = 0; i < k; i++) {
      const front = i % 2 === 1;
      const x = i === 0 ? pw / 2 : i === k - 1 ? W - pw / 2 : W / 2;
      const z = Dc + (front ? 0.05 : 0.012);
      const mirrorPanel = s.options.mirror && (k === 2 ? i === 1 : i === 1);
      const id = b.add({ slot: "fasad", pos: [x, plinth + doorH / 2, z + 0.009], size: [pw, doorH, 0.018], slide: i === 0 ? pw * 0.9 : i === k - 1 ? 0 : -pw * 0.9 });
      if (mirrorPanel) b.add({ slot: "oyna", parent: id, pos: [x, plinth + doorH / 2, z + 0.0195], size: [pw - 0.12, doorH - 0.16, 0.004] });
      b.hardware.rels += 1;
    }
    b.add({ slot: null, color: "#bfc4ca", finish: "metal", pos: [W / 2, H - 0.01, Dc + 0.04], size: [W, 0.02, 0.09] });
  } else {
    const n = Math.max(2, Math.min(7, Math.round(W / 0.5)));
    const dw = W / n;
    const doorH = H - plinth - aH - (antresol ? 0.004 : 0.004);
    for (let i = 0; i < n; i++) {
      const hinge = i % 2 === 0 ? "L" : "R";
      const x = i * dw + dw / 2;
      const id = b.door(x, plinth + doorH / 2, Dc, dw - 0.004, doorH, hinge, "fasad", true, "mid");
      if (s.options.mirror && n >= 3 && i === Math.floor(n / 2) - (n % 2 === 0 ? 1 : 0)) {
        b.add({ slot: "oyna", parent: id, pos: [x, plinth + doorH / 2, Dc + 0.0195], size: [dw - 0.1, doorH - 0.2, 0.004] });
      }
      if (antresol) b.door(x, H - aH / 2, Dc, dw - 0.004, aH - 0.008, hinge, "fasad", true, "bottom");
    }
  }
}

// ---------------- KARAVOT ----------------
function genBed(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, L = s.d / 1000;
  const FW = W + 0.06;
  b.runs[0] = { x: -FW / 2, z: 0, rot: 0 };
  const cx = FW / 2;
  // bosh qism
  b.add({ slot: "mato", shape: "round", pos: [cx, (H + 0.05) / 2, 0.05], size: [FW + 0.08, H - 0.05, 0.09] });
  // yon ramalar
  b.add({ slot: "korpus", pos: [0.0125, 0.28, 0.1 + L / 2], size: [0.025, 0.28, L] });
  b.add({ slot: "korpus", pos: [FW - 0.0125, 0.28, 0.1 + L / 2], size: [0.025, 0.28, L] });
  b.add({ slot: "korpus", pos: [cx, 0.28, 0.1 + L + 0.0125], size: [FW, 0.28, 0.025] });
  b.add({ slot: null, color: "#b8a58a", finish: "wood", pos: [cx, 0.3, 0.1 + L / 2], size: [W, 0.02, L - 0.02] });
  for (const [x, z] of [[0.05, 0.12], [FW - 0.05, 0.12], [0.05, L + 0.08], [FW - 0.05, L + 0.08]])
    b.add({ slot: "oyoq", shape: "cyl", pos: [x, 0.07, z], size: [0.05, 0.14, 0.05] });
  // matras
  b.add({ slot: "matras", shape: "round", pos: [cx, 0.42, 0.1 + L / 2], size: [W - 0.01, 0.22, L - 0.02] });
  // yostiq va adyol (dekor)
  const pillows = W > 1.2 ? 2 : 1;
  for (let i = 0; i < pillows; i++) {
    const px = pillows === 1 ? cx : cx + (i === 0 ? -W / 4 : W / 4);
    b.add({ slot: null, color: "#f4f1ea", finish: "fabric", shape: "round", pos: [px, 0.6, 0.28], size: [Math.min(0.6, W / pillows - 0.1), 0.13, 0.36] });
  }
  b.add({ slot: null, color: "#c8b8a0", finish: "fabric", shape: "round", pos: [cx, 0.54, 0.1 + L * 0.68], size: [W + 0.04, 0.05, L * 0.6] });
  b.add({ slot: null, color: "#7b5e4a", finish: "fabric", shape: "round", pos: [cx, 0.565, 0.1 + L * 0.85], size: [W + 0.06, 0.04, 0.45] });
  if (s.options.storage) b.hardware.rels += 2;
  if (s.options.nightstands) {
    for (const side of [-1, 1]) {
      const nx = side < 0 ? -0.3 : FW + 0.3;
      b.carcass(nx, 0.29, 0.2, 0.46, 0.5, 0.4);
      b.add({ slot: "oyoq", shape: "cyl", pos: [nx - 0.18, 0.02, 0.06], size: [0.03, 0.04, 0.03] });
      b.add({ slot: "oyoq", shape: "cyl", pos: [nx + 0.18, 0.02, 0.06], size: [0.03, 0.04, 0.03] });
      b.add({ slot: "oyoq", shape: "cyl", pos: [nx - 0.18, 0.02, 0.34], size: [0.03, 0.04, 0.03] });
      b.add({ slot: "oyoq", shape: "cyl", pos: [nx + 0.18, 0.02, 0.34], size: [0.03, 0.04, 0.03] });
      b.drawer(nx, 0.42, 0.4, 0.44, 0.2, 0.4);
      b.drawer(nx, 0.2, 0.4, 0.44, 0.2, 0.4);
      // chiroq
      b.add({ slot: null, color: "#e9dcc6", finish: "fabric", shape: "cyl", pos: [nx, 0.75, 0.18], size: [0.22, 0.18, 0.22] });
      b.add({ slot: null, color: "#2b2b2b", finish: "metal", shape: "cyl", pos: [nx, 0.6, 0.18], size: [0.02, 0.14, 0.02] });
    }
  }
}

// ---------------- ISH STOLI ----------------
function genDesk(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0.05, rot: 0 };
  const tt = 0.025;
  b.add({ slot: "korpus", pos: [W / 2, H - tt / 2, D / 2], size: [W, tt, D] });
  const lh = H - tt;
  const legX = [0.05, W - 0.05];
  for (const x of legX) {
    for (const z of [0.06, D - 0.06]) b.add({ slot: "metall", pos: [x, lh / 2, z], size: [0.04, lh, 0.04] });
    b.add({ slot: "metall", pos: [x, 0.02, D / 2], size: [0.045, 0.04, D - 0.04] });
    b.add({ slot: "metall", pos: [x, lh - 0.02, D / 2], size: [0.04, 0.04, D - 0.12] });
  }
  b.add({ slot: "metall", pos: [W / 2, lh - 0.02, 0.06], size: [W - 0.14, 0.04, 0.04] });
  b.add({ slot: "korpus", pos: [W / 2, lh - 0.22, 0.1], size: [W - 0.16, 0.35, 0.018] });
  if (s.options.pedestal) {
    const pw = 0.42, ph = lh - 0.06, pd = D - 0.12;
    const px = W - 0.1 - pw / 2;
    b.carcass(px, 0.03 + ph / 2, 0.08 + pd / 2, pw, ph, pd);
    const dh = ph / 3;
    for (let i = 0; i < 3; i++) b.drawer(px, 0.03 + ph - dh / 2 - i * dh, 0.08 + pd, pw - 0.004, dh - 0.004, pd);
  }
  if (s.options.shelf) {
    const sh = 0.38;
    b.add({ slot: "korpus", pos: [0.009 + 0.02, H + sh / 2, 0.14], size: [0.018, sh, 0.26] });
    b.add({ slot: "korpus", pos: [W - 0.029, H + sh / 2, 0.14], size: [0.018, sh, 0.26] });
    b.add({ slot: "korpus", pos: [W / 2, H + sh - 0.009, 0.14], size: [W - 0.04, 0.018, 0.26] });
    b.add({ slot: "korpus", pos: [W / 2, H + 0.18, 0.14], size: [W - 0.076, 0.018, 0.26] });
  }
  // monitor va aksessuarlar (dekor)
  b.add({ slot: null, color: "#141414", finish: "gloss", pos: [W * 0.45, H + 0.3, 0.25], size: [0.62, 0.36, 0.02] });
  b.add({ slot: null, color: "#2a2a2a", finish: "metal", pos: [W * 0.45, H + 0.08, 0.27], size: [0.04, 0.16, 0.04] });
  b.add({ slot: null, color: "#2a2a2a", finish: "metal", pos: [W * 0.45, H + 0.005, 0.27], size: [0.22, 0.01, 0.16] });
  b.add({ slot: null, color: "#e8e8e8", finish: "matte", pos: [W * 0.45, H + 0.008, D * 0.62], size: [0.42, 0.015, 0.13] });
  b.add({ slot: null, color: "#4f6b5a", finish: "matte", shape: "cyl", pos: [W * 0.12, H + 0.09, 0.2], size: [0.12, 0.18, 0.12] });
  b.add({ slot: null, color: "#5c8a4e", finish: "fabric", shape: "round", pos: [W * 0.12, H + 0.26, 0.2], size: [0.22, 0.2, 0.22] });
}

// ---------------- STELLAJ ----------------
function genShelf(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0, rot: 0 };
  const t = 0.018;
  const cols = Math.max(1, Math.round(W / 0.6));
  const cw = (W - t) / cols;
  const rows = Math.max(2, Math.round((H - 0.06) / 0.38));
  const rh = (H - 0.06 - t) / rows;
  for (let c = 0; c <= cols; c++) b.add({ slot: "korpus", pos: [t / 2 + c * cw, H / 2, D / 2], size: [t, H, D] });
  for (let r = 0; r <= rows; r++) b.add({ slot: "korpus", pos: [W / 2, 0.06 + t / 2 + r * rh, D / 2], size: [W - t * 2, t, D] });
  b.add({ slot: "korpus", pos: [W / 2, 0.03, D - 0.02], size: [W, 0.06, t] });
  if (s.options.back) b.add({ slot: "korpus", pos: [W / 2, H / 2, 0.004], size: [W, H, 0.008] });
  const doors = !!s.options.doors;
  for (let c = 0; c < cols; c++) {
    const cx = t + c * cw + (cw - t) / 2;
    if (doors) b.door(cx, 0.06 + t + (rh - t) / 2, D, cw - t - 0.004, rh - t - 0.004, c % 2 ? "R" : "L", "fasad", true, "top");
    if (s.options.decor) {
      for (let r = doors ? 1 : 0; r < rows; r++) {
        const seed = c * 13 + r * 7;
        const y0 = 0.06 + t + r * rh;
        const kind = Math.floor(rnd(seed) * 4);
        if (kind === 0) {
          const nb = 4 + Math.floor(rnd(seed + 1) * 6);
          for (let k = 0; k < nb; k++) {
            const bh = 0.2 + rnd(seed + k) * 0.08;
            b.add({ slot: null, color: ["#8a3b2e", "#2e4a6b", "#c9a96e", "#3d5b45", "#e3dccf", "#5a4a6b"][(seed + k) % 6], finish: "matte", pos: [cx - (cw - t) / 2 + 0.05 + k * 0.035, y0 + bh / 2, D * 0.55], size: [0.03, bh, Math.min(0.22, D * 0.7)] });
          }
        } else if (kind === 1) {
          b.add({ slot: null, color: ["#d9cbb4", "#3c3c3c", "#a5694f"][seed % 3], finish: "gloss", shape: "cyl", pos: [cx + 0.05, y0 + 0.11, D * 0.5], size: [0.11, 0.22, 0.11] });
          b.add({ slot: null, color: "#e9e4da", finish: "matte", pos: [cx - 0.12, y0 + 0.02, D * 0.5], size: [0.16, 0.04, 0.12] });
        } else if (kind === 2) {
          b.add({ slot: null, color: "#557a46", finish: "fabric", shape: "round", pos: [cx, y0 + 0.17, D * 0.5], size: [0.2, 0.18, 0.2] });
          b.add({ slot: null, color: "#efe9df", finish: "matte", shape: "cyl", pos: [cx, y0 + 0.06, D * 0.5], size: [0.13, 0.12, 0.13] });
        }
      }
    }
  }
}

// ---------------- KOMOD / TV ----------------
function genDresser(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0, rot: 0 };
  const legs = !!s.options.legs;
  const base = legs ? 0.14 : 0.06;
  const ch = H - base;
  b.carcass(W / 2, base + ch / 2, (D - 0.018) / 2, W, ch, D - 0.018, 0);
  if (legs) {
    for (const [x, z] of [[0.06, 0.06], [W - 0.06, 0.06], [0.06, D - 0.08], [W - 0.06, D - 0.08]])
      b.add({ slot: "oyoq", shape: "cyl", pos: [x, base / 2, z], size: [0.035, base, 0.035] });
  } else {
    b.add({ slot: "korpus", pos: [W / 2, base / 2, D - 0.06], size: [W - 0.02, base, 0.016] });
  }
  const cols = Math.max(1, Math.round(W / 0.6));
  const cw = W / cols;
  const rows = ch < 0.55 ? 1 : ch < 0.8 ? 2 : 3;
  const rhh = ch / rows;
  const nicheCol = s.options.niche && cols >= 3 ? Math.floor(cols / 2) : -1;
  for (let c = 0; c < cols; c++) {
    const cx = c * cw + cw / 2;
    if (c === nicheCol) {
      b.add({ slot: null, color: "#2a2522", finish: "matte", pos: [cx, base + ch / 2, D - 0.03], size: [cw - 0.04, ch - 0.04, 0.01] });
      b.add({ slot: "korpus", pos: [cx, base + ch / 2, D - 0.2], size: [cw - 0.04, 0.018, D - 0.1] });
      continue;
    }
    for (let r = 0; r < rows; r++) {
      const y = base + ch - rhh / 2 - r * rhh;
      b.drawer(cx, y, D - 0.018, cw - 0.004, rhh - 0.004, D);
    }
  }
  if (s.options.tv) {
    const tw = Math.min(1.6, W * 0.8);
    b.add({ slot: null, color: "#0c0c0d", finish: "gloss", pos: [W / 2, H + 0.08 + tw * 0.28, 0.12], size: [tw, tw * 0.56, 0.03] });
    b.add({ slot: null, color: "#1d1d1f", finish: "metal", pos: [W / 2, H + 0.04, 0.15], size: [0.3, 0.08, 0.2] });
  } else {
    b.add({ slot: null, color: "#d5c7b0", finish: "gloss", shape: "cyl", pos: [W * 0.25, H + 0.15, D / 2], size: [0.14, 0.3, 0.14] });
    b.add({ slot: null, color: "#2d2a27", finish: "matte", pos: [W * 0.7, H + 0.22, 0.04], size: [0.5, 0.42, 0.02] });
  }
}

// ---------------- DIVAN ----------------
function genSofa(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0.05, rot: 0 };
  const legH = 0.1, baseH = 0.2, armW = 0.2;
  const corner = !!s.options.corner;
  const chaiseD = 1.65;
  const seatsW = W - armW * 2;
  const n = Math.max(2, Math.round(seatsW / 0.75));
  const sw = seatsW / n;
  b.add({ slot: "korpus", pos: [W / 2, legH + baseH / 2, D / 2], size: [W - 0.02, baseH, D - 0.02] });
  b.add({ slot: "mato", shape: "round", pos: [W / 2, legH + baseH / 2, D / 2], size: [W, baseH, D] });
  if (corner) {
    b.add({ slot: "mato", shape: "round", pos: [W - armW - sw / 2, legH + baseH / 2, D + (chaiseD - D) / 2], size: [sw + 0.02, baseH, chaiseD - D] });
  }
  // suyanchiq
  b.add({ slot: "mato", shape: "round", pos: [W / 2, legH + (H - legH) / 2, 0.09], size: [W - 0.02, H - legH, 0.18] });
  // qo'ltiqlar
  b.add({ slot: "mato", shape: "round", pos: [armW / 2, legH + 0.32, D / 2], size: [armW, 0.64, D] });
  const rightArmD = corner ? chaiseD : D;
  b.add({ slot: "mato", shape: "round", pos: [W - armW / 2, legH + 0.32, rightArmD / 2], size: [armW, 0.64, rightArmD] });
  for (let i = 0; i < n; i++) {
    const cx = armW + i * sw + sw / 2;
    const isChaise = corner && i === n - 1;
    const cd = (isChaise ? chaiseD : D) - 0.22;
    b.add({ slot: "mato", shape: "round", pos: [cx, legH + baseH + 0.1, 0.2 + cd / 2], size: [sw - 0.015, 0.2, cd] });
    b.add({ slot: "mato", shape: "round", pos: [cx, legH + baseH + 0.2 + (H - legH - baseH - 0.2) / 2 + 0.04, 0.3], size: [sw - 0.03, H - legH - baseH - 0.15, 0.2] });
  }
  const legPts: [number, number][] = [[0.08, 0.08], [W - 0.08, 0.08], [0.08, D - 0.08], [W - 0.08, rightArmD - 0.08]];
  if (corner) legPts.push([W - armW - sw, chaiseD - 0.08]);
  for (const [x, z] of legPts) b.add({ slot: "oyoq", shape: "cyl", pos: [x, legH / 2, z], size: [0.04, legH, 0.04] });
  if (s.options.pillows) {
    b.add({ slot: null, color: "#d6a56b", finish: "fabric", shape: "round", pos: [armW + 0.25, legH + baseH + 0.38, 0.5], size: [0.42, 0.4, 0.13] });
    b.add({ slot: null, color: "#3e5367", finish: "fabric", shape: "round", pos: [W - armW - 0.25, legH + baseH + 0.38, 0.5], size: [0.42, 0.4, 0.13] });
  }
  // gilam (dekor)
  b.add({ slot: null, color: "#cdbfa9", finish: "fabric", pos: [W / 2, 0.004, D + 0.9], size: [Math.max(1.6, W * 0.8), 0.008, 1.4] });
  b.add({ slot: null, color: "#3b2f27", finish: "wood", shape: "cyl", pos: [W / 2, 0.21, D + 0.9], size: [0.8, 0.04, 0.8] });
  b.add({ slot: null, color: "#2a2a2a", finish: "metal", shape: "cyl", pos: [W / 2, 0.1, D + 0.9], size: [0.06, 0.2, 0.06] });
}

// ---------------- STOL ----------------
function genTable(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  const z0 = 0.9;
  b.runs[0] = { x: -W / 2, z: z0, rot: 0 };
  b.add({ slot: "korpus", pos: [W / 2, H - 0.015, D / 2], size: [W, 0.03, D] });
  b.add({ slot: "korpus", pos: [W / 2, H - 0.07, D / 2], size: [W - 0.2, 0.08, D - 0.2], area: 2 * (W - 0.2) * 0.08 + 2 * (D - 0.2) * 0.08 });
  for (const [x, z] of [[0.09, 0.09], [W - 0.09, 0.09], [0.09, D - 0.09], [W - 0.09, D - 0.09]])
    b.add({ slot: "oyoq", pos: [x, (H - 0.03) / 2, z], size: [0.05, H - 0.03, 0.05] });
  const chairs = Number(s.options.chairs || 0);
  const pos: { x: number; z: number; r: number }[] = [];
  if (chairs >= 2) {
    const perSide = Math.max(1, Math.floor((chairs - (chairs >= 6 ? 2 : 0)) / 2));
    for (let i = 0; i < perSide; i++) {
      const x = (W / (perSide + 1)) * (i + 1);
      pos.push({ x, z: -0.28, r: 0 });
      pos.push({ x, z: D + 0.28, r: Math.PI });
    }
    if (chairs >= 6) {
      pos.push({ x: -0.3, z: D / 2, r: Math.PI / 2 });
      pos.push({ x: W + 0.3, z: D / 2, r: -Math.PI / 2 });
    }
  }
  pos.slice(0, chairs).forEach((c) => chair(b, c.x, c.z, c.r));
  b.add({ slot: null, color: "#efe9df", finish: "gloss", shape: "cyl", pos: [W / 2, H + 0.06, D / 2], size: [0.3, 0.12, 0.3] });
  b.add({ slot: null, color: "#c96a3d", finish: "matte", shape: "round", pos: [W / 2, H + 0.14, D / 2], size: [0.12, 0.09, 0.12] });
  b.add({ slot: null, color: "#d7cbb9", finish: "fabric", pos: [W / 2, 0.004, D / 2], size: [W + 1.2, 0.008, D + 1.2] });
}

function chair(b: Builder, x: number, z: number, r: number) {
  const c = Math.cos(r), sn = Math.sin(r);
  const tr = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  const rot = (w: number, d: number): [number, number] => (Math.abs(sn) > 0.5 ? [d, w] : [w, d]);
  const [sx, sz] = tr(0, 0);
  const [sw, sd] = rot(0.44, 0.44);
  b.add({ slot: "korpus", pos: [sx, 0.44, sz], size: [sw, 0.03, sd] });
  const [cw2, cd2] = rot(0.42, 0.42);
  b.add({ slot: "mato", shape: "round", pos: [sx, 0.475, sz], size: [cw2, 0.05, cd2] });
  const [bx, bz] = tr(0, -0.2);
  const [bw, bd] = rot(0.44, 0.03);
  b.add({ slot: "korpus", pos: [bx, 0.72, bz], size: [bw, 0.42, bd] });
  for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) {
    const [px, pz] = tr(lx, lz);
    b.add({ slot: "oyoq", pos: [px, 0.21, pz], size: [0.03, 0.42, 0.03] });
  }
}

// ---------------- VANNA ----------------
function genVanity(b: Builder, s: Selection) {
  const W = s.w / 1000, H = s.h / 1000, D = s.d / 1000;
  b.runs[0] = { x: -W / 2, z: 0, rot: 0 };
  const y0 = 0.3;
  const Dc = D - 0.03;
  b.carcass(W / 2, y0 + H / 2, Dc / 2, W, H, Dc);
  if (s.options.drawers) {
    const n = H > 0.6 ? 2 : 1;
    const dh = H / n;
    const cols = W > 1.1 ? 2 : 1;
    for (let c = 0; c < cols; c++)
      for (let i = 0; i < n; i++)
        b.drawer(W / cols / 2 + (c * W) / cols, y0 + H - dh / 2 - i * dh, Dc, W / cols - 0.004, dh - 0.004, Dc);
  } else {
    const n = W > 0.8 ? 2 : 1;
    for (let i = 0; i < n; i++) b.door(W / n / 2 + (i * W) / n, y0 + H / 2, Dc, W / n - 0.004, H - 0.004, i === 0 ? "L" : "R", "fasad", true, "top");
  }
  b.add({ slot: "stoleshnitsa", pos: [W / 2, y0 + H + 0.012, D / 2], size: [W + 0.01, 0.024, D], length: W });
  b.add({ slot: null, color: "#fbfbf9", finish: "gloss", shape: "round", pos: [W / 2, y0 + H + 0.07, D / 2 + 0.02], size: [Math.min(0.55, W * 0.55), 0.12, 0.38] });
  b.add({ slot: null, color: "#d8dce1", finish: "metal", shape: "cyl", pos: [W / 2, y0 + H + 0.13, 0.07], size: [0.03, 0.22, 0.03] });
  b.add({ slot: null, color: "#d8dce1", finish: "metal", pos: [W / 2, y0 + H + 0.23, 0.12], size: [0.025, 0.025, 0.12] });
  b.add({ slot: null, color: "#dfe6e8", finish: "gloss", pos: [W / 2, 1.4, 0.004], size: [Math.max(W + 0.6, 1.4), 2.0, 0.008] });
  const mw = W * 0.85, mh = 0.75, my = y0 + H + 0.35 + mh / 2;
  if (s.options.mirror_cab) {
    b.carcass(W / 2, my, 0.075, mw, mh, 0.15);
    const n = mw > 0.7 ? 2 : 1;
    for (let i = 0; i < n; i++) b.door(mw / n / 2 + (i * mw) / n + (W - mw) / 2, my, 0.15, mw / n - 0.004, mh - 0.004, i === 0 ? "L" : "R", "oyna", false);
    b.add({ slot: null, color: "#fff6e0", finish: "gloss", pos: [W / 2, my + mh / 2 + 0.03, 0.08], size: [mw * 0.6, 0.03, 0.06] });
  } else {
    b.add({ slot: "oyna", shape: "round", pos: [W / 2, my, 0.01], size: [mw, mh, 0.012] });
  }
}

const GENERATORS: Record<FurnitureKind, (b: Builder, s: Selection) => void> = {
  kitchen: genKitchen,
  wardrobe: genWardrobe,
  bed: genBed,
  desk: genDesk,
  shelf: genShelf,
  dresser: genDresser,
  sofa: genSofa,
  table: genTable,
  vanity: genVanity,
};

export function toWorld(run: Run, p: [number, number, number]): [number, number, number] {
  const c = Math.cos(run.rot), s = Math.sin(run.rot);
  return [run.x + p[0] * c + p[2] * s, p[1], run.z - p[0] * s + p[2] * c];
}

export function generate(kind: FurnitureKind, sel: Selection): Model {
  const b = new Builder();
  (GENERATORS[kind] || genDresser)(b, sel);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const p of b.parts) {
    const run = b.runs[p.run];
    const swap = Math.abs(Math.sin(run.rot)) > 0.5;
    const half = [(swap ? p.size[2] : p.size[0]) / 2, p.size[1] / 2, (swap ? p.size[0] : p.size[2]) / 2];
    const w = toWorld(run, p.pos);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], w[i] - half[i]);
      max[i] = Math.max(max[i], w[i] + half[i]);
    }
  }
  return {
    parts: b.parts,
    runs: b.runs,
    hardware: b.hardware,
    bounds: { min, max },
    wallLeft: kind === "kitchen" && sel.options.layout === "L",
  };
}

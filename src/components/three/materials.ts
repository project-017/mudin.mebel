"use client";
import * as THREE from "three";
import type { Finish } from "@/lib/types";

const texCache = new Map<string, THREE.Texture>();

function canvasTex(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Kulrang yog'och tolasi — material rangi bilan ko'paytiriladi */
export function woodTexture() {
  return canvasTex("wood", 512, (ctx, s) => {
    const r = rand(7);
    ctx.fillStyle = "#e6e6e6";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 140; i++) {
      const y = r() * s;
      const a = 0.04 + r() * 0.12;
      const dark = r() > 0.4;
      ctx.strokeStyle = dark ? `rgba(60,40,30,${a})` : `rgba(255,255,255,${a})`;
      ctx.lineWidth = 0.6 + r() * 2.6;
      ctx.beginPath();
      const amp = 2 + r() * 8, freq = 0.004 + r() * 0.012, ph = r() * 10;
      for (let x = 0; x <= s; x += 8) {
        const yy = y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1) * amp * 0.25;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // sichqon ko'zlari (knots)
    for (let k = 0; k < 3; k++) {
      const cx = r() * s, cy = r() * s;
      for (let j = 0; j < 6; j++) {
        ctx.strokeStyle = `rgba(70,45,30,${0.06 + j * 0.01})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 14 + j * 6, 4 + j * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
}

export function marbleTexture() {
  return canvasTex("marble", 512, (ctx, s) => {
    const r = rand(13);
    ctx.fillStyle = "#f2f2f2";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(90,90,95,${0.05 + r() * 0.18})`;
      ctx.lineWidth = 0.5 + r() * 2.2;
      ctx.beginPath();
      let x = r() * s, y = r() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 18; k++) {
        x += (r() - 0.3) * 50;
        y += (r() - 0.5) * 40;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

export function fabricTexture() {
  return canvasTex("fabric", 256, (ctx, s) => {
    const r = rand(21);
    const img = ctx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const x = i % s, y = Math.floor(i / s);
      const weave = ((x % 4 < 2) !== (y % 4 < 2) ? 8 : -8);
      const v = 222 + weave + (r() - 0.5) * 26;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, 3);
}

export function parquetTexture() {
  return canvasTex("parquet", 1024, (ctx, s) => {
    const r = rand(31);
    const pw = s / 8, ph = s / 2;
    for (let col = 0; col < 8; col++) {
      const off = col % 2 ? ph / 2 : 0;
      for (let row = -1; row < 3; row++) {
        const x = col * pw, y = row * ph + off;
        const l = 150 + r() * 40;
        ctx.fillStyle = `rgb(${l + 40},${l + 14},${l - 22})`;
        ctx.fillRect(x, y, pw, ph);
        for (let g = 0; g < 12; g++) {
          ctx.strokeStyle = `rgba(80,50,30,${0.05 + r() * 0.08})`;
          ctx.lineWidth = 1 + r() * 2;
          ctx.beginPath();
          const gx = x + r() * pw;
          ctx.moveTo(gx, y);
          ctx.bezierCurveTo(gx + (r() - 0.5) * 10, y + ph / 3, gx + (r() - 0.5) * 10, y + (2 * ph) / 3, gx + (r() - 0.5) * 6, y + ph);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(60,40,25,0.45)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, pw, ph);
      }
    }
  }, 3);
}

export function tileTexture() {
  return canvasTex("tile", 512, (ctx, s) => {
    ctx.fillStyle = "#dcd8d2";
    ctx.fillRect(0, 0, s, s);
    const n = 4;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const g = 228 + ((i + j) % 2) * 6;
        ctx.fillStyle = `rgb(${g},${g - 2},${g - 6})`;
        ctx.fillRect(i * (s / n) + 3, j * (s / n) + 3, s / n - 6, s / n - 6);
      }
  }, 4);
}

const matCache = new Map<string, THREE.Material>();

export function makeMaterial(finish: Finish | undefined, color: string): THREE.Material {
  const key = `${finish}|${color}`;
  if (matCache.has(key)) return matCache.get(key)!;
  let m: THREE.Material;
  switch (finish) {
    case "wood":
      m = new THREE.MeshStandardMaterial({ color, map: woodTexture(), roughness: 0.6, metalness: 0 });
      break;
    case "gloss":
      m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06, metalness: 0 });
      break;
    case "metal":
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.92 });
      break;
    case "marble":
      m = new THREE.MeshPhysicalMaterial({ color, map: marbleTexture(), roughness: 0.18, clearcoat: 0.7, clearcoatRoughness: 0.1 });
      break;
    case "fabric":
      m = new THREE.MeshStandardMaterial({ color, map: fabricTexture(), roughness: 0.96, metalness: 0 });
      break;
    case "glass":
      m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.38, clearcoat: 1 });
      break;
    case "mirror":
      // To'liq metall oyna atrof-muhit qorong'i bo'lsa qora ko'rinadi — kumushsimon yorug' yuzaga yaqinlashtiramiz
      m = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color).lerp(new THREE.Color("#dfe7ea"), 0.65),
        roughness: 0.06, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4,
      });
      break;
    default:
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 });
  }
  matCache.set(key, m);
  return m;
}

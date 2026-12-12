"use client";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { generate, type Part } from "@/lib/furniture/generate";
import { defaultOptions } from "@/lib/furniture/kinds";
import type { PublicProduct, Selection, Template } from "@/lib/types";
import { makeMaterial } from "./materials";

/** Bitta yashirin WebGL renderer orqali shablonlarning haqiqiy 3D rasmlarini yaratish */
let renderer: THREE.WebGLRenderer | null = null;
let envTex: THREE.Texture | null = null;
const cache = new Map<string, string>();
const queue: (() => void)[] = [];
let busy = false;

function getRenderer() {
  if (renderer) return renderer;
  const canvas = document.createElement("canvas");
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(420, 320, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  return renderer;
}

function buildMesh(p: Part, mat: THREE.Material) {
  const [w, h, d] = p.size;
  let geo: THREE.BufferGeometry;
  if (p.shape === "round") geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.045, Math.min(w, h, d) / 2.2));
  else if (p.shape === "cyl") geo = new THREE.CylinderGeometry(w / 2, w / 2, h, 20);
  else geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p.pos);
  if (p.shape === "cyl" && p.label === "rail") m.rotation.z = Math.PI / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function renderThumb(tpl: Pick<Template, "kind" | "config" | "id">, products: PublicProduct[], sel?: Selection): Promise<string> {
  const s: Selection = sel || {
    w: tpl.config.dims.w[2], h: tpl.config.dims.h[2], d: tpl.config.dims.d[2],
    materials: tpl.config.defaults, options: defaultOptions(tpl.kind, tpl.config.optionDefaults),
  };
  const key = JSON.stringify([tpl.kind, s, tpl.config.defaults]);
  if (cache.has(key)) return Promise.resolve(cache.get(key)!);
  return new Promise((resolve) => {
    queue.push(() => {
      try {
        resolve(draw(tpl, products, s, key));
      } catch {
        resolve("");
      }
    });
    pump();
  });
}

function pump() {
  if (busy) return;
  const job = queue.shift();
  if (!job) return;
  busy = true;
  requestAnimationFrame(() => {
    job();
    busy = false;
    pump();
  });
}

function draw(tpl: Pick<Template, "kind" | "config">, products: PublicProduct[], s: Selection, key: string) {
  const r = getRenderer();
  const model = generate(tpl.kind, s);
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6);
  dl.position.set(2.5, 5, 4);
  dl.castShadow = true;
  dl.shadow.mapSize.set(1024, 1024);
  Object.assign(dl.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  dl.shadow.radius = 6;
  scene.add(dl);

  const matFor = (p: Part) => {
    if (!p.slot) return makeMaterial(p.finish, p.color || "#ccc");
    const list = products.filter((x) => x.type === p.slot);
    const want = s.materials[p.slot] || tpl.config.defaults?.[p.slot];
    const prod = list.find((x) => x.id === want) || list[0];
    return makeMaterial(prod?.finish || "matte", prod?.color || "#d8d2c8");
  };
  for (const [ri, run] of model.runs.entries()) {
    const g = new THREE.Group();
    g.position.set(run.x, 0, run.z);
    g.rotation.y = run.rot;
    for (const p of model.parts.filter((x) => x.run === ri)) g.add(buildMesh(p, matFor(p)));
    scene.add(g);
  }
  // soya uchun pol
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const { min, max } = model.bounds;
  const c = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  const span = Math.max(max[0] - min[0], (max[1] - min[1]) * 1.25, (max[2] - min[2]) * 0.9);
  const cam = new THREE.PerspectiveCamera(32, 420 / 320, 0.05, 100);
  const dist = span / (2 * Math.tan((32 * Math.PI) / 360)) * 1.05 + (max[2] - min[2]) * 0.4;
  cam.position.set(c.x + dist * 0.5, c.y + dist * 0.32, max[2] + dist * 0.8);
  cam.lookAt(c);
  r.setClearColor(0x000000, 0);
  r.render(scene, cam);
  const url = r.domElement.toDataURL("image/png");
  scene.traverse((o) => {
    if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
  });
  cache.set(key, url);
  return url;
}

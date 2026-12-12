"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { Camera, ImagePlus, RotateCcw, X, Download, Move, Sun } from "lucide-react";
import { generate } from "@/lib/furniture/generate";
import type { FurnitureKind, PublicProduct, Selection, TemplateConfig } from "@/lib/types";
import { FurnitureModel } from "./FurnitureModel";
import { Lights } from "./Scene";

interface Props {
  kind: FurnitureKind;
  selection: Selection;
  config: Pick<TemplateConfig, "defaults">;
  products: PublicProduct[];
  onClose: () => void;
}

interface Xf {
  x: number;
  y: number;
  scale: number;
  rot: number;
  tilt: number;
}

function Rig({ tilt, height }: { tilt: number; height: number }) {
  const { camera } = useThree();
  useEffect(() => {
    const dist = 4.2;
    const t = (tilt * Math.PI) / 180;
    camera.position.set(0, height * 0.5 + Math.sin(t) * dist, Math.cos(t) * dist);
    camera.lookAt(0, height * 0.45, 0);
  }, [camera, tilt, height]);
  return null;
}

export default function ARView({ kind, selection, config, products, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const glRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"camera" | "photo" | "none">("none");
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState<string>("");
  const [shot, setShot] = useState<string | null>(null);
  const [light, setLight] = useState(1);
  const [xf, setXf] = useState<Xf>({ x: 0, y: -0.6, scale: 0.85, rot: 0, tilt: 8 });
  const stream = useRef<MediaStream | null>(null);
  const model = useMemo(() => generate(kind, selection), [kind, selection]);
  const center = useMemo(() => {
    const { min, max } = model.bounds;
    return new THREE.Vector3((min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2);
  }, [model]);
  const height = model.bounds.max[1];

  const startCamera = useCallback(async () => {
    setErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      stream.current = s;
      setMode("camera");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setErr("Kameraga ruxsat berilmadi yoki qurilmada kamera topilmadi. Devor rasmini yuklab ko'rishingiz mumkin.");
      setMode("none");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, [startCamera]);

  // --- gestlar: bitta barmoq — siljitish, ikki barmoq — masshtab va burish
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ xf: Xf; d: number; a: number; cx: number; cy: number } | null>(null);
  const area = useRef<HTMLDivElement>(null);

  const onDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    snap();
  };
  const snap = () => {
    const pts = [...pointers.current.values()];
    if (!pts.length) return (start.current = null);
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const d = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    const a = pts.length > 1 ? Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) : 0;
    start.current = { xf, d, a, cx, cy };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const s = start.current;
    const h = area.current?.clientHeight || 800;
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const k = 3.4 / h;
    const next: Xf = { ...s.xf, x: s.xf.x + (cx - s.cx) * k, y: s.xf.y - (cy - s.cy) * k };
    if (pts.length > 1 && s.d > 0) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const a = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      next.scale = Math.max(0.15, Math.min(3, s.xf.scale * (d / s.d)));
      next.rot = s.xf.rot + ((a - s.a) * 180) / Math.PI;
    }
    setXf(next);
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    snap();
  };
  const onWheel = (e: React.WheelEvent) => {
    setXf((p) => ({ ...p, scale: Math.max(0.15, Math.min(3, p.scale * (e.deltaY > 0 ? 0.94 : 1.06))) }));
  };

  const takeShot = () => {
    const gl = glRef.current;
    if (!gl) return;
    const W = gl.width, H = gl.height;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    const drawCover = (img: CanvasImageSource, iw: number, ih: number) => {
      const s = Math.max(W / iw, H / ih);
      ctx.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
    };
    if (mode === "camera" && videoRef.current) drawCover(videoRef.current, videoRef.current.videoWidth, videoRef.current.videoHeight);
    else if (photoImg.current) drawCover(photoImg.current, photoImg.current.naturalWidth, photoImg.current.naturalHeight);
    else {
      ctx.fillStyle = "#ddd";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(gl, 0, 0);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.font = `600 ${Math.round(W / 34)}px sans-serif`;
    ctx.fillText("mebel.mudin", W * 0.04, H * 0.06);
    setShot(c.toDataURL("image/jpeg", 0.9));
    try {
      (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { notificationOccurred: (t: string) => void } } } }).Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
    } catch {}
  };

  const photoImg = useRef<HTMLImageElement>(null);
  const onFile = (f?: File) => {
    if (!f) return;
    stream.current?.getTracks().forEach((t) => t.stop());
    const url = URL.createObjectURL(f);
    setPhoto(url);
    setMode("photo");
    setErr("");
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white select-none">
      {mode === "camera" && <video ref={videoRef} playsInline muted autoPlay className="absolute inset-0 h-full w-full object-cover" />}
      {mode === "photo" && photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={photoImg} src={photo} alt="devor" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {mode === "none" && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_30%,#3a3029,#120f0d)] p-8 text-center">
          <div className="max-w-xs">
            <Camera className="mx-auto mb-4 h-10 w-10 opacity-60" />
            <p className="text-sm text-white/80">{err || "Kamera ishga tushirilmoqda..."}</p>
          </div>
        </div>
      )}

      <div
        ref={area}
        className="absolute inset-0"
        style={{ touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={onWheel}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 45, position: [0, 1, 4.2] }}
          gl={{ alpha: true, preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: light }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            glRef.current = gl.domElement;
          }}
        >
          <Suspense fallback={null}>
            <Lights />
            <group position={[xf.x, xf.y, 0]} scale={xf.scale} rotation={[0, (xf.rot * Math.PI) / 180, 0]}>
              <group position={[-center.x, 0, -center.z]}>
                <FurnitureModel model={model} selection={selection} config={config} products={products} />
              </group>
              <ContactShadows position={[0, 0.002, 0]} opacity={0.55} scale={8} blur={2.4} far={2} resolution={512} />
            </group>
          </Suspense>
          <Rig tilt={xf.tilt} height={height} />
        </Canvas>
      </div>

      {/* yuqori panel */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-black/45 backdrop-blur-md">
          <X className="h-5 w-5" />
        </button>
        <div className="rounded-full bg-black/45 px-4 py-2 text-xs font-medium backdrop-blur-md">
          <Move className="mr-1.5 inline h-3.5 w-3.5" />
          Suring · 2 barmoq bilan kattalashtiring/buring
        </div>
        <label className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-black/45 backdrop-blur-md">
          <ImagePlus className="h-5 w-5" />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>

      {/* pastki panel */}
      <div className="absolute inset-x-0 bottom-0 space-y-3 bg-gradient-to-t from-black/75 to-transparent p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-xs">
          <span className="text-white/70">Burish</span>
          <input type="range" min={-180} max={180} value={xf.rot} onChange={(e) => setXf({ ...xf, rot: +e.target.value })} className="ar-range" />
          <span className="text-white/70">Ko'rish burchagi</span>
          <input type="range" min={-5} max={45} value={xf.tilt} onChange={(e) => setXf({ ...xf, tilt: +e.target.value })} className="ar-range" />
          <span className="text-white/70"><Sun className="inline h-3.5 w-3.5" /> Yorug'lik</span>
          <input type="range" min={0.5} max={1.8} step={0.05} value={light} onChange={(e) => setLight(+e.target.value)} className="ar-range" />
        </div>
        <div className="flex items-center justify-center gap-6">
          <button onClick={() => setXf({ x: 0, y: -0.6, scale: 0.85, rot: 0, tilt: 8 })} className="grid h-12 w-12 place-items-center rounded-full bg-white/15 backdrop-blur-md">
            <RotateCcw className="h-5 w-5" />
          </button>
          <button onClick={takeShot} className="grid h-[72px] w-[72px] place-items-center rounded-full border-4 border-white/90 bg-white/25 backdrop-blur-md active:scale-95">
            <span className="h-12 w-12 rounded-full bg-white" />
          </button>
          {mode !== "camera" ? (
            <button onClick={startCamera} className="grid h-12 w-12 place-items-center rounded-full bg-white/15 backdrop-blur-md">
              <Camera className="h-5 w-5" />
            </button>
          ) : (
            <span className="h-12 w-12" />
          )}
        </div>
      </div>

      {shot && (
        <div className="absolute inset-0 z-10 flex flex-col bg-black/90 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between pb-3">
            <span className="text-sm font-semibold">Surat tayyor</span>
            <button onClick={() => setShot(null)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15"><X className="h-5 w-5" /></button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shot} alt="AR surat" className="min-h-0 flex-1 rounded-2xl object-contain" />
          <p className="py-3 text-center text-xs text-white/60">Saqlash uchun rasmni bosib turing yoki tugmani bosing</p>
          <a href={shot} download="mebel-mudin.jpg" className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3.5 font-semibold text-black">
            <Download className="h-4 w-4" /> Yuklab olish
          </a>
        </div>
      )}
    </div>
  );
}

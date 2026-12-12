"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { generate, type Model } from "@/lib/furniture/generate";
import type { FurnitureKind, PublicProduct, Selection, TemplateConfig } from "@/lib/types";
import { FurnitureModel } from "./FurnitureModel";
import { parquetTexture, tileTexture } from "./materials";

export type CameraView = "3d" | "front" | "top";

export interface SceneProps {
  kind: FurnitureKind;
  selection: Selection;
  config: Pick<TemplateConfig, "defaults">;
  products: PublicProduct[];
  open?: boolean;
  view?: CameraView;
  wall?: string;
  floor?: "parquet" | "tile" | "concrete";
  showDims?: boolean;
  onCanvas?: (c: HTMLCanvasElement) => void;
  className?: string;
  background?: string;
  autoRotate?: boolean;
}

function Room({ model, wall, floor }: { model: Model; wall: string; floor: string }) {
  const { min, max } = model.bounds;
  const H = Math.max(2.8, max[1] + 0.35);
  const leftX = model.wallLeft ? min[0] : min[0] - 0.9;
  const rightX = max[0] + 1.6;
  const depth = Math.max(4, max[2] + 2.5);
  const floorMat = useMemo(() => {
    if (floor === "concrete") return new THREE.MeshStandardMaterial({ color: "#a9a6a1", roughness: 0.9 });
    const map = floor === "tile" ? tileTexture() : parquetTexture();
    return new THREE.MeshStandardMaterial({ map, roughness: floor === "tile" ? 0.35 : 0.7 });
  }, [floor]);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: wall, roughness: 0.95 }), [wall]);
  const w = rightX - leftX;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(leftX + rightX) / 2, 0, depth / 2]} receiveShadow material={floorMat}>
        <planeGeometry args={[w, depth]} />
      </mesh>
      <mesh position={[(leftX + rightX) / 2, H / 2, -0.002]} receiveShadow material={wallMat}>
        <planeGeometry args={[w, H]} />
      </mesh>
      <mesh position={[leftX - 0.002, H / 2, depth / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wallMat}>
        <planeGeometry args={[depth, H]} />
      </mesh>
      {/* plintuslar */}
      <mesh position={[(leftX + rightX) / 2, 0.04, 0.008]}>
        <boxGeometry args={[w, 0.08, 0.016]} />
        <meshStandardMaterial color="#f4f1ec" roughness={0.6} />
      </mesh>
      <mesh position={[leftX + 0.008, 0.04, depth / 2]}>
        <boxGeometry args={[0.016, 0.08, depth]} />
        <meshStandardMaterial color="#f4f1ec" roughness={0.6} />
      </mesh>
      {/* deraza yorug'ligi */}
      <mesh position={[leftX + 0.003, 1.55, Math.min(depth - 0.8, max[2] + 1.2)]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.2, 1.4]} />
        <meshBasicMaterial color="#fffaf0" toneMapped={false} />
      </mesh>
    </group>
  );
}

function CameraRig({ model, view, dimsKey }: { model: Model; view: CameraView; dimsKey: string }) {
  const { camera, controls, size } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: OrbitImpl | null; size: { width: number; height: number } };
  useEffect(() => {
    const { min, max } = model.bounds;
    const c = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const span = Math.max(max[0] - min[0], (max[1] - min[1]) * 1.1, (max[2] - min[2]) * 0.8);
    const aspect = size.width / Math.max(1, size.height);
    const fit = span / (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.min(1, aspect) * 1.12;
    const dist = Math.max(1.6, fit + (max[2] - min[2]) * 0.5);
    if (view === "front") camera.position.set(c.x, c.y + 0.05, max[2] + dist);
    else if (view === "top") camera.position.set(c.x, c.y + dist * 1.25, c.z + 0.05);
    else camera.position.set(c.x + dist * 0.42, c.y + dist * 0.28, max[2] + dist * 0.85);
    camera.near = 0.05;
    camera.far = 100;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.copy(c);
      controls.update();
    } else camera.lookAt(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, dimsKey, controls, size.width, size.height]);
  return null;
}

function Dims({ model }: { model: Model }) {
  const { min, max } = model.bounds;
  const y = max[1] + 0.12;
  const z = max[2] + 0.05;
  const x2 = max[0] + 0.12;
  const label = (t: string) => (
    <div style={{ background: "rgba(20,17,14,.82)", color: "#fff", padding: "2px 7px", borderRadius: 6, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap", fontFamily: "inherit" }}>{t}</div>
  );
  return (
    <group>
      <Line points={[[min[0], y, z], [max[0], y, z]]} color="#1c1a18" lineWidth={1.4} />
      <Line points={[[min[0], y - 0.05, z], [min[0], y + 0.05, z]]} color="#1c1a18" lineWidth={1.4} />
      <Line points={[[max[0], y - 0.05, z], [max[0], y + 0.05, z]]} color="#1c1a18" lineWidth={1.4} />
      <Html position={[(min[0] + max[0]) / 2, y + 0.07, z]} center>{label(`${Math.round((max[0] - min[0]) * 1000)} mm`)}</Html>
      <Line points={[[x2, 0, z], [x2, max[1], z]]} color="#1c1a18" lineWidth={1.4} />
      <Html position={[x2 + 0.05, max[1] / 2, z]} center>{label(`${Math.round(max[1] * 1000)} mm`)}</Html>
    </group>
  );
}

function CanvasGrab({ onCanvas }: { onCanvas?: (c: HTMLCanvasElement) => void }) {
  const { gl } = useThree();
  useEffect(() => {
    onCanvas?.(gl.domElement);
  }, [gl, onCanvas]);
  return null;
}

export function Lights({ shadows = true }: { shadows?: boolean }) {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[2.5, 4.5, 4]}
        intensity={1.5}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3, 3, 2]} intensity={0.35} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[10, 5, 1]} />
        <Lightformer intensity={1.4} position={[-5, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} color="#fff4e2" />
        <Lightformer intensity={1} position={[5, 2, 4]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer intensity={0.6} position={[0, 2, 8]} scale={[10, 3, 1]} color="#f2efe9" />
      </Environment>
    </>
  );
}

export default function Scene({
  kind, selection, config, products, open, view = "3d", wall = "#ebe5dc", floor = "parquet",
  showDims, onCanvas, className, background = "#f3eee7", autoRotate,
}: SceneProps) {
  const model = useMemo(() => generate(kind, selection), [kind, selection]);
  const dimsKey = `${kind}-${Math.round(selection.w / 50)}-${Math.round(selection.h / 50)}-${Math.round(selection.d / 50)}-${selection.options.layout}`;
  const controls = useRef<OrbitImpl>(null);
  return (
    <div className={className} style={{ touchAction: "none" }}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 38, position: [3, 2, 5] }}
        gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={[background]} />
        <fog attach="fog" args={[background, 9, 22]} />
        <Suspense fallback={null}>
          <Lights />
          <Room model={model} wall={wall} floor={floor} />
          <FurnitureModel model={model} selection={selection} config={config} products={products} open={open} />
          {showDims && <Dims model={model} />}
        </Suspense>
        <OrbitControls
          ref={controls}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={0.8}
          maxDistance={14}
          maxPolarAngle={Math.PI / 2 - 0.03}
          autoRotate={autoRotate}
          autoRotateSpeed={0.6}
        />
        <CameraRig model={model} view={view} dimsKey={dimsKey} />
        <CanvasGrab onCanvas={onCanvas} />
      </Canvas>
    </div>
  );
}

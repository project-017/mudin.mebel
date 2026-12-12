"use client";
import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Model, Part } from "@/lib/furniture/generate";
import type { PublicProduct, Selection, SlotType, TemplateConfig } from "@/lib/types";
import { makeMaterial } from "./materials";

interface Props {
  model: Model;
  selection: Selection;
  config: Pick<TemplateConfig, "defaults">;
  products: PublicProduct[];
  open?: boolean;
  shadows?: boolean;
}

function useMaterialFor(products: PublicProduct[], selection: Selection, config: Props["config"]) {
  return useMemo(() => {
    const cache = new Map<SlotType, THREE.Material>();
    return (p: Part) => {
      if (!p.slot) return makeMaterial(p.finish, p.color || "#cccccc");
      if (cache.has(p.slot)) return cache.get(p.slot)!;
      const list = products.filter((x) => x.type === p.slot && x.active);
      const want = selection.materials[p.slot] || config.defaults?.[p.slot];
      const prod = list.find((x) => x.id === want) || list[0];
      const m = makeMaterial(prod?.finish || "matte", prod?.color || "#d8d2c8");
      cache.set(p.slot, m);
      return m;
    };
  }, [products, selection.materials, config.defaults]);
}

function PartMesh({ p, mat, shadows }: { p: Part; mat: THREE.Material; shadows?: boolean }) {
  const [w, h, d] = p.size;
  if (p.shape === "round") {
    const r = Math.min(0.045, Math.min(w, h, d) / 2.2);
    return (
      <RoundedBox args={[w, h, d]} radius={r} smoothness={4} position={p.pos} material={mat} castShadow={shadows} receiveShadow={shadows} />
    );
  }
  if (p.shape === "cyl") {
    const horizontal = p.label === "rail";
    return (
      <mesh position={p.pos} rotation={horizontal ? [0, 0, Math.PI / 2] : [0, 0, 0]} material={mat} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[w / 2, w / 2, h, 28]} />
      </mesh>
    );
  }
  return (
    <mesh position={p.pos} material={mat} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
}

function Animated({ p, open, children }: { p: Part; open: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const isDoor = !!p.door;
  const pivot: [number, number, number] = isDoor
    ? p.door === "L"
      ? [p.pos[0] - p.size[0] / 2, p.pos[1], p.pos[2]]
      : p.door === "R"
        ? [p.pos[0] + p.size[0] / 2, p.pos[1], p.pos[2]]
        : [p.pos[0], p.pos[1] + p.size[1] / 2, p.pos[2]]
    : [0, 0, 0];
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = Math.min(1, dt * 6);
    if (isDoor) {
      const target = open ? (p.door === "L" ? -1.75 : p.door === "R" ? 1.75 : 0) : 0;
      const targetX = open && p.door === "T" ? -1.2 : 0;
      g.rotation.y += (target - g.rotation.y) * k;
      g.rotation.x += (targetX - g.rotation.x) * k;
    } else if (p.drawer) {
      g.position.z += ((open ? p.drawer : 0) - g.position.z) * k;
    } else if (p.slide) {
      g.position.x += ((open ? p.slide : 0) - g.position.x) * k;
    }
  });
  if (isDoor) {
    return (
      <group ref={ref} position={pivot}>
        <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
      </group>
    );
  }
  return <group ref={ref}>{children}</group>;
}

export function FurnitureModel({ model, selection, config, products, open = false, shadows = true }: Props) {
  const matFor = useMaterialFor(products, selection, config);
  const children = useMemo(() => {
    const m = new Map<string, Part[]>();
    for (const p of model.parts) if (p.parent) {
      if (!m.has(p.parent)) m.set(p.parent, []);
      m.get(p.parent)!.push(p);
    }
    return m;
  }, [model]);

  return (
    <group>
      {model.runs.map((run, ri) => (
        <group key={ri} position={[run.x, 0, run.z]} rotation={[0, run.rot, 0]}>
          {model.parts
            .filter((p) => p.run === ri && !p.parent)
            .map((p) => {
              const kids = children.get(p.id) || [];
              const node = (
                <>
                  <PartMesh p={p} mat={matFor(p)} shadows={shadows} />
                  {kids.map((k) => (
                    <PartMesh key={k.id} p={k} mat={matFor(k)} shadows={shadows} />
                  ))}
                </>
              );
              return p.door || p.drawer || p.slide ? (
                <Animated key={p.id} p={p} open={open}>
                  {node}
                </Animated>
              ) : (
                <group key={p.id}>{node}</group>
              );
            })}
        </group>
      ))}
    </group>
  );
}

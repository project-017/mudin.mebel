import {
  ChefHat, BedDouble, Sofa, Briefcase, Baby, DoorClosed, DoorOpen, Bath, Wrench, Truck, Search, Archive, Shirt,
  Armchair, Lamp, Hammer, Sparkles, Box, type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  chef: ChefHat, bed: BedDouble, sofa: Sofa, briefcase: Briefcase, baby: Baby, wardrobe: DoorClosed, door: DoorOpen,
  bath: Bath, wrench: Wrench, truck: Truck, search: Search, drawer: Archive, shirt: Shirt, armchair: Armchair,
  lamp: Lamp, hammer: Hammer, sparkles: Sparkles, box: Box,
};

export const ICON_KEYS = Object.keys(ICONS);

export function Icon({ name, className }: { name?: string | null; className?: string }) {
  const C = ICONS[name || "box"] || Box;
  return <C className={className} />;
}

export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-8 w-8 shrink-0">
        <rect width="64" height="64" rx="16" fill={light ? "#1d1a17" : "#c99a6b"} />
        <path d="M14 44V24l9 10 9-10 9 10 9-10v20" fill="none" stroke={light ? "#c99a6b" : "#12100e"} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display text-[1.35rem] leading-none tracking-tight">
        mebel<span className={light ? "text-[#b8865b]" : "text-brass"}>.</span>mudin
      </span>
    </span>
  );
}

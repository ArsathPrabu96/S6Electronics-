import { BatteryCharging, Bot, Boxes, Cable, CircuitBoard, Component, Cpu, PackageOpen, Radar, Wrench, type LucideIcon } from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  cpu: Cpu,
  radar: Radar,
  boxes: Boxes,
  component: Component,
  cable: Cable,
  "battery-charging": BatteryCharging,
  "circuit-board": CircuitBoard,
  bot: Bot,
  "package-open": PackageOpen,
  wrench: Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? Cpu;
  return <Icon className={className} aria-hidden />;
}

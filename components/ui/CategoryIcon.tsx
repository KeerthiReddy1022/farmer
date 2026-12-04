"use client";

import {
  Bug,
  Droplets,
  FlaskConical,
  Flower2,
  HeartPulse,
  MapPin,
  Package,
  Receipt,
  ShieldAlert,
  Shovel,
  Sprout,
  Tractor,
  Truck,
  Users,
  Waves,
  Wheat,
  Wrench,
  Zap,
} from "lucide-react";

const ICON_MAP = {
  "Seeds Purchase": Sprout,
  Fertilizers: FlaskConical,
  "Pesticides & Insecticides": Bug,
  "Herbicides & Weed Control": ShieldAlert,
  "Drip Irrigation": Droplets,
  "Irrigation & Water Charges": Waves,
  "Electricity & Fuel": Zap,
  "Land Preparation": Shovel,
  "Tractor & Ploughing": Tractor,
  "Labour & Wages": Users,
  "Sowing & Planting": Flower2,
  "Crop Maintenance": HeartPulse,
  Harvesting: Wheat,
  Packaging: Package,
  Transportation: Truck,
  "Machinery & Equipment": Wrench,
  "Land Rent": MapPin,
  "Other Expenses": Receipt,
} as const;

export function CategoryIcon({
  category,
  className = "h-5 w-5",
}: {
  category: string;
  className?: string;
}) {
  const Icon = ICON_MAP[category as keyof typeof ICON_MAP] ?? Receipt;
  return <Icon className={className} />;
}

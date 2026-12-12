"use client";

import { HydroponicAssembly } from "@/components/3d/assemblies/HydroponicAssembly";
import { LampVaseAssembly } from "@/components/3d/assemblies/LampVaseAssembly";
import { OrganizerAssembly } from "@/components/3d/assemblies/OrganizerAssembly";
import { PiggyBankScienceAssembly } from "@/components/3d/assemblies/PiggyBankScienceAssembly";
import type { CraftAssemblyProps } from "@/components/3d/assemblies/types";

export function DynamicCraftAssembly(props: CraftAssemblyProps) {
  const titleLower = props.craftTitle.toLowerCase();
  const slug = props.baseModelSlug;
  const styleMode = props.visualVariant?.style_mode;

  // 1. Hydroponic / Pot / Garden / Propagation / Terrarium
  if (
    slug === "botol-hidroponik" ||
    styleMode === "hydroponic" ||
    titleLower.includes("hidroponik") ||
    titleLower.includes("pot") ||
    titleLower.includes("tanam") ||
    titleLower.includes("stek") ||
    titleLower.includes("terarium") ||
    titleLower.includes("pembibitan") ||
    props.category === "kebun"
  ) {
    // Cardboard garden seed tray uses slotted organizer grid geometry
    if (
      props.material.toLowerCase().includes("kardus") &&
      (titleLower.includes("tray") || titleLower.includes("kotak"))
    ) {
      return <OrganizerAssembly {...props} />;
    }
    return <HydroponicAssembly {...props} />;
  }

  // 2. Geometric Lamps / Lanterns / Minimalist Vases
  if (
    slug === "botol-lampu-faset" ||
    styleMode === "glow_lamp" ||
    titleLower.includes("lampu") ||
    titleLower.includes("lampion") ||
    titleLower.includes("lentera") ||
    titleLower.includes("kunang") ||
    titleLower.includes("vas") ||
    props.category === "dekorasi"
  ) {
    return <LampVaseAssembly {...props} />;
  }

  // 3. Target Piggy Bank / Science Prop / Dispenser
  if (
    titleLower.includes("celengan") ||
    titleLower.includes("target") ||
    titleLower.includes("sains") ||
    titleLower.includes("peraga") ||
    titleLower.includes("dispenser")
  ) {
    return <PiggyBankScienceAssembly {...props} />;
  }

  // 4. Desk Organizers / Stands / Stationery Holders / Cardboard Racks
  if (
    slug === "botol-organizer" ||
    slug === "kardus-stand" ||
    slug === "kaleng-dekorasi" ||
    titleLower.includes("organizer") ||
    titleLower.includes("wadah") ||
    titleLower.includes("rak") ||
    titleLower.includes("stand") ||
    props.category === "fungsional"
  ) {
    return <OrganizerAssembly {...props} />;
  }

  // 5. Dynamic AI Custom Fallback based on visual style or material
  if (props.category === "kriya") {
    return <PiggyBankScienceAssembly {...props} />;
  }

  return <OrganizerAssembly {...props} />;
}

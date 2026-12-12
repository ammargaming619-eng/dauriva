import type {
  BaseModelSlug,
  CraftIdeaCategory,
  VisualVariant,
} from "@/lib/types";

export interface CraftAssemblyProps {
  activeStep: number;
  totalSteps: number;
  exploded: boolean;
  material: string;
  category: CraftIdeaCategory;
  craftTitle: string;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
}

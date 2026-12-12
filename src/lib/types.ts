export type UserRole = "warga" | "pengelola";

export type WasteStream = "organik" | "anorganik" | "residu";

export type LocationStatus = "tersedia" | "hampir_penuh" | "penuh" | "ditutup";

export type LocationType = "bank_sampah" | "tps3r" | "tpa_tertutup";

export type DiyRegion =
  | "Kota Yogyakarta"
  | "Sleman"
  | "Bantul"
  | "Kulon Progo"
  | "Gunungkidul";

export type FacilityTypeLabel =
  | "TPST"
  | "TPS3R"
  | "Bank Sampah Induk"
  | "Bank Sampah Unit"
  | "Depo"
  | "TPA";

export type ValidationSource = "official" | "pengelola" | "warga";

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface BankSampahLocation {
  id: string;
  name: string;
  district: string;
  region?: DiyRegion;
  address: string;
  type: LocationType;
  categoryLabel: "Bank Sampah" | "Mitra Kompos & Maggot" | "TPA Ditutup";
  facilityTypeLabel?: FacilityTypeLabel;
  status: LocationStatus;
  coordinates: GeoCoordinates;
  capacityPercent: number;
  maxCapacityKg?: number;
  currentLoadKg?: number;
  manualClosed?: boolean;
  validationSource?: ValidationSource;
  lastUpdatedIso?: string;
  citizenReportCount?: number;
  distanceKm: number;
  etaMinutes: number;
  acceptedStreams: WasteStream[];
  openHours: string;
  dailyDivertedKg: number;
  note: string;
  supabaseId?: string;
}

export interface LocationCapacitySummary {
  id: string;
  name: string;
  region: DiyRegion;
  facilityTypeLabel: string;
  status: LocationStatus;
  capacityPercent: number;
  currentLoadKg: number;
  maxCapacityKg: number;
  acceptedStreams: WasteStream[];
  district: string;
}

export interface WasteCategoryDefinition {
  id: string;
  stream: WasteStream;
  label: string;
  shortLabel: string;
  hexColor: string;
  description: string;
  examples: string[];
  contaminationRule: string;
  greenPointsPerKg: number;
  disposalAction: string;
}

export type RaporGrade = "A+" | "A" | "B+" | "B";

export interface SchoolLeaderboardEntry {
  rank: number;
  id: string;
  schoolName: string;
  district: string;
  adiwiyataLevel: "Mandiri" | "Nasional" | "Provinsi" | "Kabupaten";
  greenPoints: number;
  streakDays: number;
  divertedFromTpaKg: number;
  sortingAccuracyPercent: number;
  raporGrade: RaporGrade;
}

export interface DetectedWasteItem {
  name: string;
  stream: WasteStream;
  clean: boolean;
}

export interface WasteAuditResult {
  primaryStream: WasteStream;
  contaminationFound: boolean;
  contaminationNotes: string;
  detectedItems: DetectedWasteItem[];
  recommendedAction: string;
  estimatedGreenPoints: number;
  confidencePercent: number;
}

export type KreasiWasteType =
  | "Botol PET"
  | "Kardus"
  | "Plastik Kemasan"
  | "Organik"
  | "Botol Kaca";

export type KreasiPresetVariant =
  | "hydroponic"
  | "organizer"
  | "woven-bag"
  | "composter"
  | "glass-lamp"
  | "custom";

export interface KreasiArtwork {
  id: string;
  title: string;
  creator: string;
  schoolOrClass: string;
  wasteType: KreasiWasteType;
  savedKg: number;
  appreciationPoints: number;
  appreciatedByUser?: boolean;
  imageDataUrl?: string;
  presetVariant: KreasiPresetVariant;
  steps: [string, string, string];
  curatorNote?: string;
  likes?: number;
  isFeatured?: boolean;
  supabaseId?: string;
}

export type ActivityCategory =
  | "scan"
  | "upload"
  | "deposit"
  | "tutorial"
  | "appreciation"
  | "redeem";

export interface ActivityLogEntry {
  id: string;
  title: string;
  locationOrModule: string;
  stream: WasteStream;
  kgAmount: number;
  greenPointsDelta: number;
  timestampLabel: string;
  activityType?: ActivityCategory;
  userName?: string;
  userOrigin?: string;
  materialBadge?: string;
  createdAtIso?: string;
  statusLabel?: string;
  scanSessionId?: string;
  supabaseId?: string;
}

export type ScanCondition = "lolos" | "perlu_bilas" | "terkontaminasi";

export type ScanPresetId =
  | "mixed_canteen"
  | "clean_pet"
  | "clean_cardboard"
  | "sachet_residu"
  | "oily_cardboard"
  | "organic_food";

export const R3_CATEGORIES = ["REUSE", "RECYCLE", "REDUCE"] as const;
export type R3Category = (typeof R3_CATEGORIES)[number];

export interface ScanDetectedItem {
  id: string;
  name: string;
  category: WasteStream;
  condition: ScanCondition;
  reason: string;
  estimated_weight_gram: number;
  points_earned: number;
  bbox: [number, number, number, number];
  isRecyclable: boolean;
  r3_categories: R3Category[];
  r3_advice: string;
}

export interface ScanAgentStep {
  step: number;
  title: string;
  detail: string;
  status: "done" | "warn" | "alert";
}

export interface ScanDropPointRecommendation {
  locationId: string;
  locationName: string;
  district: string;
  capacityPercent: number;
  distanceKm: number;
  reason: string;
}

export interface ScanUpcycleSuggestion {
  title: string;
  wasteType: KreasiWasteType;
  savedKgEstimate: number;
  reason: string;
}

export interface ScanAgentResponse {
  source: "gemini" | "simulation";
  model: string;
  summary: string;
  overall_status: "scan" | "warn" | "alert";
  total_points: number;
  total_diverted_gram: number;
  isRecyclable: boolean;
  r3_categories: R3Category[];
  r3_advice: string;
  items: ScanDetectedItem[];
  agent_steps: ScanAgentStep[];
  recommended_actions: {
    route_to_drop_point: ScanDropPointRecommendation;
    suggest_3d_upcycle: ScanUpcycleSuggestion | null;
    kiosk_voice_instruction: string;
  };
}

export type UpcycleModelPreset =
  | "pet_hydroponic"
  | "cardboard_organizer"
  | "tin_can_craft"
  | "ecobrick_module";

export type UpcycleStepIcon = "scissors" | "sprout" | "droplets" | "wrench";

export interface UpcycleTutorialStep {
  step_number: number;
  title: string;
  description: string;
  icon_type: UpcycleStepIcon;
  tools_tags: string[];
  material_tags: string[];
  highlight_part: string;
}

export interface UpcycleTutorialPlan {
  source: "gemini" | "simulation";
  project_title: string;
  matched_materials: string[];
  difficulty: "Mudah" | "Menengah";
  estimated_minutes: number;
  saved_weight_kg: number;
  bonus_points: number;
  model_preset: UpcycleModelPreset;
  steps: UpcycleTutorialStep[];
}

export type CraftIdeaCategory =
  | "fungsional"
  | "kebun"
  | "dekorasi"
  | "kriya";

export interface CraftIdeaOption {
  id: string;
  material: string;
  category: CraftIdeaCategory;
  categoryLabel: string;
  craftTitle: string;
  shortDescription: string;
  estimatedMinutes: number;
  points: number;
  difficulty: "Mudah" | "Menengah";
  modelPreset: UpcycleModelPreset;
}

export interface SelectedCraftSession {
  material: string;
  category: CraftIdeaCategory;
  categoryLabel: string;
  craftTitle: string;
  difficulty: "Mudah" | "Menengah";
  estimatedMinutes: number;
  modelPreset: UpcycleModelPreset;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
  customSteps?: RecommendUpcycleStep[];
  usedTools?: string[];
  matchBadge?: string;
  bonusPoints?: number;
  customNotes?: string;
}

export interface SelectiveUpcycleContext {
  detectedObject: string;
  selectedCategory: string;
  availableTools: string[];
  customNotes: string;
  selectedRecommendation?: UpcycleRecommendation | null;
}

export interface GeneratedCraftStep {
  stepNumber: number;
  title: string;
  description: string;
  highlightPart: string;
  toolTip?: string;
  cutLineLabel?: string;
}

export interface GeneratedCraftGuide {
  source: "gemini" | "simulation";
  craftTitle: string;
  material: string;
  category: CraftIdeaCategory;
  categoryLabel: string;
  difficulty: "Mudah" | "Menengah";
  estimatedMinutes: number;
  bonusPoints: number;
  savedWeightKg: number;
  modelPreset: UpcycleModelPreset;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
  matchBadge?: string;
  customNotes?: string;
  toolsAndMaterials: string[];
  steps: GeneratedCraftStep[];
}

export const BASE_MODEL_SLUGS = [
  "botol-organizer",
  "botol-hidroponik",
  "botol-lampu-faset",
  "kardus-stand",
  "kaleng-dekorasi",
  "custom-blueprint",
] as const;

export type BaseModelSlug = (typeof BASE_MODEL_SLUGS)[number];

export const VISUAL_STYLE_MODES = [
  "natural",
  "painted_decor",
  "hydroponic",
  "glow_lamp",
] as const;

export type VisualStyleMode = (typeof VISUAL_STYLE_MODES)[number];

export interface VisualVariant {
  style_mode: VisualStyleMode;
  primary_color: string;
  show_accessories: boolean;
}

export interface RecommendUpcycleStep {
  step_number: number;
  title: string;
  instruction: string;
  tool_tip: string;
  focus_part: string;
}

export interface UpcycleRecommendation {
  id: string;
  kategori: string;
  judul: string;
  deskripsi: string;
  alat_terpakai: string[];
  badge_kecocokan: string;
  estimasi_waktu: string;
  poin_hijau: number;
  base_model_slug: BaseModelSlug;
  visual_variant: VisualVariant;
  steps: RecommendUpcycleStep[];
}

export interface RecommendUpcycleRequest {
  detectedObject: string;
  category: string;
  availableTools: string[];
  customNotes?: string;
  skipFilter?: boolean;
}

export interface RecommendUpcycleResponse {
  source: "gemini" | "simulation";
  model?: string;
  riva_summary: string;
  recommendations: UpcycleRecommendation[];
}

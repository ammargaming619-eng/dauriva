import type { UpcycleModelPreset, UpcycleTutorialPlan } from "@/lib/types";

export const UPCYCLE_QUICK_CHIPS = [
  { id: "Botol PET", label: "Botol PET" },
  { id: "Kardus Bekas", label: "Kardus Bekas" },
  { id: "Kaleng Bekas", label: "Kaleng" },
  { id: "Kemasan Saset", label: "Saset" },
];

export const UPCYCLE_TUTORIAL_PRESETS: Record<
  UpcycleModelPreset,
  UpcycleTutorialPlan
> = {
  pet_hydroponic: {
    source: "simulation",
    project_title: "Pot Hidroponik Botol PET",
    matched_materials: ["Botol PET 600ml"],
    difficulty: "Mudah",
    estimated_minutes: 15,
    saved_weight_kg: 0.35,
    bonus_points: 40,
    model_preset: "pet_hydroponic",
    steps: [
      {
        step_number: 1,
        title: "Potong Botol & Balik Corong",
        description:
          "Bilas botol PET hingga bersih, lalu potong tepat di sepertiga bagian atas menggunakan gunting atau cutter secara hati-hati.",
        icon_type: "scissors",
        tools_tags: ["Gunting", "Cutter"],
        material_tags: ["Botol Plastik PET"],
        highlight_part: "cut_line",
      },
      {
        step_number: 2,
        title: "Pasang Sumbu Kapiler & Air",
        description:
          "Lubangi tutup botol, selipkan tali katun sebagai sumbu kapiler air, lalu isi bagian bawah botol dengan air secukupnya.",
        icon_type: "droplets",
        tools_tags: ["Paku Hangat"],
        material_tags: ["Tali Katun", "Air Bersih"],
        highlight_part: "wick_water",
      },
      {
        step_number: 3,
        title: "Isi Media & Bibit Tanaman",
        description:
          "Balik bagian atas botol ke dalam penampung bawah, isi sekam/tanah subur, dan tanam bibit kangkung atau cabai sekolah.",
        icon_type: "sprout",
        tools_tags: ["Sekop Mini"],
        material_tags: ["Media Tanam", "Bibit Tanaman"],
        highlight_part: "soil_plant",
      },
    ],
  },
  cardboard_organizer: {
    source: "simulation",
    project_title: "Organizer Meja Kardus",
    matched_materials: ["Kardus Bekas Kering", "Kertas Kraft"],
    difficulty: "Mudah",
    estimated_minutes: 20,
    saved_weight_kg: 0.65,
    bonus_points: 35,
    model_preset: "cardboard_organizer",
    steps: [
      {
        step_number: 1,
        title: "Buat Alas & Dinding Belakang Kokoh",
        description:
          "Pastikan kardus kering tanpa noda minyak, lalu potong dua lapis alas bawah serta dinding penyangga miring setinggi 18 cm.",
        icon_type: "scissors",
        tools_tags: ["Penggaris Besi", "Cutter"],
        material_tags: ["Kardus Bekas"],
        highlight_part: "base",
      },
      {
        step_number: 2,
        title: "Rangkai Sekat Kompartemen Buku & Pena",
        description:
          "Buat celah pengunci (slot) pada panel samping dan selipkan sekat pembagi agar buku catatan, penggaris, dan alat tulis tersusun rapi.",
        icon_type: "wrench",
        tools_tags: ["Lem Kertas"],
        material_tags: ["Sekat Kardus"],
        highlight_part: "dividers",
      },
      {
        step_number: 3,
        title: "Lapisi Tepi & Pasang Label Kelas",
        description:
          "Rapikan pinggiran kardus dengan selotip kertas kraft agar tahan lama untuk meja belajar siswa atau ruang guru.",
        icon_type: "sprout",
        tools_tags: ["Gunting"],
        material_tags: ["Selotip Kraft"],
        highlight_part: "finish",
      },
    ],
  },
  tin_can_craft: {
    source: "simulation",
    project_title: "Celengan & Tempat Pena Kaleng",
    matched_materials: ["Kaleng Bekas Bersih", "Kertas Warna"],
    difficulty: "Mudah",
    estimated_minutes: 15,
    saved_weight_kg: 0.25,
    bonus_points: 30,
    model_preset: "tin_can_craft",
    steps: [
      {
        step_number: 1,
        title: "Cuci & Keringkan Kaleng Bekas",
        description:
          "Bersihkan sisa makanan/minuman pada kaleng hingga bebas bau dan keringkan sempurna di tempat teduh.",
        icon_type: "droplets",
        tools_tags: ["Spons Cuci"],
        material_tags: ["Kaleng Bekas"],
        highlight_part: "body",
      },
      {
        step_number: 2,
        title: "Amankan Tepi Mulut Kaleng",
        description:
          "Tekan bagian tepi dalam menggunakan tang pipih atau tutup dengan lilitan tali rami / selotip tebal agar aman bagi tangan siswa.",
        icon_type: "wrench",
        tools_tags: ["Tang Pipih"],
        material_tags: ["Tali Rami"],
        highlight_part: "rim",
      },
      {
        step_number: 3,
        title: "Pasang Penutup & Pita Dekorasi Adiwiyata",
        description:
          "Balut badan kaleng dengan sabuk kertas daur ulang dan pasang tutup berlubang untuk celengan kelas atau wadah kuas.",
        icon_type: "scissors",
        tools_tags: ["Gunting"],
        material_tags: ["Kertas Daur Ulang"],
        highlight_part: "lid",
      },
    ],
  },
  ecobrick_module: {
    source: "simulation",
    project_title: "Modul Ecobrick Kemasan Saset",
    matched_materials: ["Kemasan Saset Kering", "Botol PET 600ml"],
    difficulty: "Menengah",
    estimated_minutes: 30,
    saved_weight_kg: 0.5,
    bonus_points: 40,
    model_preset: "ecobrick_module",
    steps: [
      {
        step_number: 1,
        title: "Cuci, Keringkan & Gunting Saset Kecil",
        description:
          "Pastikan bungkus saset bebas minyak/cairan lalu gunting menjadi potongan kecil 2 cm agar mudah dipadatkan merata.",
        icon_type: "scissors",
        tools_tags: ["Gunting"],
        material_tags: ["Kemasan Saset"],
        highlight_part: "cut_sachet",
      },
      {
        step_number: 2,
        title: "Padatkan ke Dalam Botol PET Kering",
        description:
          "Masukkan potongan saset sedikit demi sedikit dan tekan rapat dengan tongkat kayu hingga botol terasa keras seperti batu bata.",
        icon_type: "wrench",
        tools_tags: ["Tongkat Kayu"],
        material_tags: ["Botol PET Kering"],
        highlight_part: "pack_bottle",
      },
      {
        step_number: 3,
        title: "Timbang, Segel Tutup & Susun Modul Bangku",
        description:
          "Pastikan berat minimal 200 g per botol 600 ml, tutup rapat, lalu rangkai beberapa modul ecobrick menjadi bangku taman sekolah.",
        icon_type: "sprout",
        tools_tags: ["Timbangan Dapur"],
        material_tags: ["Tutup Botol Rapat"],
        highlight_part: "cap_seal",
      },
    ],
  },
};

export function matchUpcyclePreset(
  materialsQuery: string,
  scannedItems: string[] = []
): UpcycleTutorialPlan {
  const combined = `${materialsQuery} ${scannedItems.join(" ")}`.toLowerCase();

  let presetKey: UpcycleModelPreset = "pet_hydroponic";
  if (
    combined.includes("kardus") ||
    combined.includes("karton") ||
    combined.includes("box")
  ) {
    presetKey = "cardboard_organizer";
  } else if (
    combined.includes("kaleng") ||
    combined.includes("aluminium") ||
    combined.includes("tin")
  ) {
    presetKey = "tin_can_craft";
  } else if (
    combined.includes("saset") ||
    combined.includes("sachet") ||
    combined.includes("ecobrick") ||
    combined.includes("plastik kemasan")
  ) {
    presetKey = "ecobrick_module";
  }

  const base = UPCYCLE_TUTORIAL_PRESETS[presetKey];
  return {
    ...base,
    matched_materials:
      scannedItems.length > 0 && !materialsQuery.trim()
        ? scannedItems
        : materialsQuery.trim()
        ? [materialsQuery.trim()]
        : base.matched_materials,
  };
}

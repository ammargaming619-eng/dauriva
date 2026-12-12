import {
  aggregateResponseR3,
  hasReuseOrRecycle,
  isReduceOnlyCategories,
} from "@/lib/data/r3-utils";
import type {
  CraftIdeaCategory,
  CraftIdeaOption,
  GeneratedCraftGuide,
  KreasiWasteType,
  R3Category,
  ScanAgentResponse,
  UpcycleModelPreset,
} from "@/lib/types";

export const CRAFT_SESSION_KEY = "dauriva_selected_craft";

export type ScanDecision =
  | {
      mode: "craftable";
      primaryItemName: string;
      materialLabel: string;
      estimatedWeightGram: number;
      primaryBbox: [number, number, number, number];
      r3Categories: R3Category[];
      r3Advice: string;
      ideas: CraftIdeaOption[];
    }
  | {
      mode: "divert_only";
      wasteKind: "organik" | "residu";
      isReduceOnly: boolean;
      primaryItemName: string;
      estimatedWeightGram: number;
      badgeLabel: string;
      title: string;
      reason: string;
      severity: "amber" | "crimson";
      r3Categories: R3Category[];
      r3Advice: string;
    };

export function mapMaterialToPreset(material: string): UpcycleModelPreset {
  const m = material.toLowerCase();
  if (m.includes("kardus") || m.includes("karton") || m.includes("kertas")) {
    return "cardboard_organizer";
  }
  if (m.includes("kaleng") || m.includes("aluminium") || m.includes("tin")) {
    return "tin_can_craft";
  }
  if (m.includes("kaca") || m.includes("saset") || m.includes("kemasan")) {
    return "ecobrick_module";
  }
  return "pet_hydroponic";
}

export function mapMaterialToWasteType(material: string): KreasiWasteType {
  const m = material.toLowerCase();
  if (m.includes("kardus") || m.includes("karton")) return "Kardus";
  if (m.includes("kaca")) return "Botol Kaca";
  if (m.includes("saset") || m.includes("kemasan")) return "Plastik Kemasan";
  if (m.includes("organik")) return "Organik";
  return "Botol PET";
}

export function getCraftIdeasForMaterial(material: string): CraftIdeaOption[] {
  const m = material.toLowerCase();

  if (m.includes("kardus") || m.includes("karton")) {
    return [
      {
        id: "kardus-fungsional",
        material: "Kardus Bekas Kering",
        category: "fungsional",
        categoryLabel: "Alat Fungsional",
        craftTitle: "Organizer Meja & Wadah Alat Tulis",
        shortDescription:
          "Rak sekat bertingkat untuk merapikan buku, kabel, dan alat tulis.",
        estimatedMinutes: 20,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "cardboard_organizer",
      },
      {
        id: "kardus-kebun",
        material: "Kardus Bekas Kering",
        category: "kebun",
        categoryLabel: "Kebun & Hidroponik",
        craftTitle: "Kotak Pembibitan & Mulsa Kebun",
        shortDescription:
          "Tray semai biodegradable untuk bibit sayuran dan penahan gulma.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "cardboard_organizer",
      },
      {
        id: "kardus-dekorasi",
        material: "Kardus Bekas Kering",
        category: "dekorasi",
        categoryLabel: "Hiasan & Dekorasi",
        craftTitle: "Kap Lampu Geometris Minimalis",
        shortDescription:
          "Irisan kisi kardus berlapis yang memancarkan siluet cahaya hangat.",
        estimatedMinutes: 25,
        points: 40,
        difficulty: "Menengah",
        modelPreset: "cardboard_organizer",
      },
      {
        id: "kardus-kriya",
        material: "Kardus Bekas Kering",
        category: "kriya",
        categoryLabel: "Kriya & Edukasi",
        craftTitle: "Diorama Geografi & Rak Kartu",
        shortDescription:
          "Alat peraga kelas tiga dimensi dan kotak kartu belajar siswa.",
        estimatedMinutes: 20,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "cardboard_organizer",
      },
    ];
  }

  if (m.includes("kaleng") || m.includes("aluminium")) {
    return [
      {
        id: "kaleng-fungsional",
        material: "Kaleng Aluminium Bersih",
        category: "fungsional",
        categoryLabel: "Alat Fungsional",
        craftTitle: "Wadah Alat Tulis Industrial Rapi",
        shortDescription:
          "Tempat kuas, penggaris, dan spidol dengan tepi lilitan aman.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "tin_can_craft",
      },
      {
        id: "kaleng-kebun",
        material: "Kaleng Aluminium Bersih",
        category: "kebun",
        categoryLabel: "Kebun & Hidroponik",
        craftTitle: "Pot Gantung Herbal Dinding",
        shortDescription:
          "Pot sukulen dan daun mint berdrainase rapi untuk pagar sekolah.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "tin_can_craft",
      },
      {
        id: "kaleng-dekorasi",
        material: "Kaleng Aluminium Bersih",
        category: "dekorasi",
        categoryLabel: "Hiasan & Dekorasi",
        craftTitle: "Lampion Perforasi Motif Bintang",
        shortDescription:
          "Lentera meja berlubang pola artistik dengan lampu LED baterai.",
        estimatedMinutes: 25,
        points: 40,
        difficulty: "Menengah",
        modelPreset: "tin_can_craft",
      },
      {
        id: "kaleng-kriya",
        material: "Kaleng Aluminium Bersih",
        category: "kriya",
        categoryLabel: "Kriya & Edukasi",
        craftTitle: "Celengan Target Poin Adiwiyata",
        shortDescription:
          "Celengan tertutup rapat dengan pelindung tepi dan stiker target.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "tin_can_craft",
      },
    ];
  }

  if (m.includes("kaca")) {
    return [
      {
        id: "kaca-fungsional",
        material: "Botol Kaca Bening",
        category: "fungsional",
        categoryLabel: "Alat Fungsional",
        craftTitle: "Dispenser Minyak & Air Meja",
        shortDescription:
          "Botol tuang higienis dengan tutup corong untuk dapur ramah lingkungan.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "ecobrick_module",
      },
      {
        id: "kaca-kebun",
        material: "Botol Kaca Bening",
        category: "kebun",
        categoryLabel: "Kebun & Hidroponik",
        craftTitle: "Propagasi Stek Sirih Gading",
        shortDescription:
          "Wadah pembiakan akar tanaman air bening untuk meja belajar.",
        estimatedMinutes: 10,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "pet_hydroponic",
      },
      {
        id: "kaca-dekorasi",
        material: "Botol Kaca Bening",
        category: "dekorasi",
        categoryLabel: "Hiasan & Dekorasi",
        craftTitle: "Lampu Tidur Kunang-Kunang USB",
        shortDescription:
          "Botol kaca berbalut untaian LED hangat berdaya USB hemat energi.",
        estimatedMinutes: 15,
        points: 40,
        difficulty: "Mudah",
        modelPreset: "ecobrick_module",
      },
      {
        id: "kaca-kriya",
        material: "Botol Kaca Bening",
        category: "kriya",
        categoryLabel: "Kriya & Edukasi",
        craftTitle: "Terarium Mini Lapisan Tanah",
        shortDescription:
          "Model siklus ekosistem tertutup lengkap dengan kerikil dan lumut.",
        estimatedMinutes: 25,
        points: 40,
        difficulty: "Menengah",
        modelPreset: "pet_hydroponic",
      },
    ];
  }

  // Default: Botol Plastik PET
  return [
    {
      id: "pet-fungsional",
      material: "Botol Plastik PET",
      category: "fungsional",
      categoryLabel: "Alat Fungsional",
      craftTitle: "Organizer Meja & Wadah Alat Tulis",
      shortDescription:
        "Wadah modular transparan untuk pulpen, kuas, dan pengisi daya.",
      estimatedMinutes: 15,
      points: 40,
      difficulty: "Mudah",
      modelPreset: "cardboard_organizer",
    },
    {
      id: "pet-kebun",
      material: "Botol Plastik PET",
      category: "kebun",
      categoryLabel: "Kebun & Hidroponik",
      craftTitle: "Pot Hidroponik Sistem Sumbu",
      shortDescription:
        "Pot self-watering dua tingkat untuk kangkung, sawi, atau cabai.",
      estimatedMinutes: 15,
      points: 40,
      difficulty: "Mudah",
      modelPreset: "pet_hydroponic",
    },
    {
      id: "pet-dekorasi",
      material: "Botol Plastik PET",
      category: "dekorasi",
      categoryLabel: "Hiasan & Dekorasi",
      craftTitle: "Lampu Tidur Geometris / Vas Minimalis",
      shortDescription:
        "Vas faset cahaya berpotongan rapi untuk sudut ruang belajar.",
      estimatedMinutes: 20,
      points: 40,
      difficulty: "Menengah",
      modelPreset: "ecobrick_module",
    },
    {
      id: "pet-kriya",
      material: "Botol Plastik PET",
      category: "kriya",
      categoryLabel: "Kriya & Edukasi",
      craftTitle: "Celengan Target / Alat Peraga Sains",
      shortDescription:
        "Alat peraga roket air atau celengan transparan bertarget harian.",
      estimatedMinutes: 20,
      points: 40,
      difficulty: "Mudah",
      modelPreset: "tin_can_craft",
    },
  ];
}

export function evaluateScanDecision(
  scanResult: ScanAgentResponse
): ScanDecision {
  const aggregatedR3 =
    scanResult.r3_categories?.length > 0
      ? {
          r3_categories: scanResult.r3_categories,
          r3_advice: scanResult.r3_advice,
        }
      : aggregateResponseR3(scanResult.items);

  const craftableItem = scanResult.items.find(
    (item) =>
      item.category === "anorganik" &&
      item.condition !== "terkontaminasi" &&
      hasReuseOrRecycle(item.r3_categories) &&
      !isReduceOnlyCategories(item.r3_categories)
  );

  if (craftableItem) {
    const label = craftableItem.name;
    const craftablePool = scanResult.items.filter(
      (i) =>
        i.category === "anorganik" &&
        i.condition !== "terkontaminasi" &&
        hasReuseOrRecycle(i.r3_categories)
    );
    const totalCraftWeight = craftablePool.reduce(
      (sum, i) => sum + i.estimated_weight_gram,
      0
    );

    return {
      mode: "craftable",
      primaryItemName: label,
      materialLabel: label,
      estimatedWeightGram: Math.max(25, totalCraftWeight),
      primaryBbox: craftableItem.bbox,
      r3Categories: craftableItem.r3_categories,
      r3Advice: craftableItem.r3_advice || aggregatedR3.r3_advice,
      ideas: getCraftIdeasForMaterial(label),
    };
  }

  const allReduceOnly =
    scanResult.items.length > 0 &&
    scanResult.items.every((i) => isReduceOnlyCategories(i.r3_categories));

  const organicItems = scanResult.items.filter((i) => i.category === "organik");
  const isOrganicDominant =
    !allReduceOnly &&
    organicItems.length > 0 &&
    organicItems.length >=
      scanResult.items.filter((i) => i.category === "residu").length;

  const primaryItem =
    (isOrganicDominant ? organicItems[0] : scanResult.items[0]) ??
    scanResult.items[0];
  const primaryName = primaryItem?.name ?? "Sampah Terpilah";
  const totalWeight = scanResult.items.reduce(
    (sum, i) => sum + i.estimated_weight_gram,
    0
  );

  if (isOrganicDominant) {
    return {
      mode: "divert_only",
      wasteKind: "organik",
      isReduceOnly: false,
      primaryItemName: primaryName,
      estimatedWeightGram: Math.max(50, totalWeight),
      badgeLabel: "Organik • Salurkan ke Kompos / TPS3R",
      title: `${primaryName} Tidak Disarankan untuk Upcycling 3D`,
      reason:
        "Sampah organik cepat terurai sehingga tidak cocok dijadikan kerajinan permanen. Salurkan ke TPST / TPS3R Mitra Kompos & Maggot terdekat se-DIY untuk diolah menjadi pupuk bernilai.",
      severity: "amber",
      r3Categories: primaryItem?.r3_categories ?? ["RECYCLE"],
      r3Advice: primaryItem?.r3_advice || aggregatedR3.r3_advice,
    };
  }

  const isMultilayer =
    primaryName.toLowerCase().includes("sachet") ||
    primaryName.toLowerCase().includes("multilayer");

  return {
    mode: "divert_only",
    wasteKind: "residu",
    isReduceOnly: true,
    primaryItemName: primaryName,
    estimatedWeightGram: Math.max(10, totalWeight),
    badgeLabel: "Residu / Tidak Layak DIY",
    title: `${primaryName} Tidak Layak Didaur Ulang Mandiri`,
    reason: isMultilayer
      ? "Kemasan multilayer foil / berminyak tidak bisa didaur ulang mandiri menjadi kerajinan rumah tangga karena karakteristik material komposit."
      : "Material terkontaminasi minyak / kuah tidak layak diolah mandiri agar tidak merusak bahan daur ulang lain. Segera isolasi dan arahkan ke TPS3R terdekat se-DIY.",
    severity: "crimson",
    r3Categories: primaryItem?.r3_categories ?? ["REDUCE"],
    r3Advice: primaryItem?.r3_advice || aggregatedR3.r3_advice,
  };
}

export function generateLocalCraftGuide(input: {
  material?: string;
  category?: string;
  craftTitle?: string;
}): GeneratedCraftGuide {
  const material = (input.material ?? "Botol Plastik PET").trim() || "Botol Plastik PET";
  const ideas = getCraftIdeasForMaterial(material);
  const matchedByCat = ideas.find((i) => i.category === input.category);
  const matchedByTitle = ideas.find(
    (i) =>
      input.craftTitle &&
      i.craftTitle.toLowerCase() === input.craftTitle.trim().toLowerCase()
  );
  const chosen = matchedByTitle ?? matchedByCat ?? ideas[1] ?? ideas[0]!;

  const finalTitle = input.craftTitle?.trim() || chosen.craftTitle;
  const preset = chosen.modelPreset;
  const category = (matchedByCat?.category ?? chosen.category) as CraftIdeaCategory;

  if (preset === "cardboard_organizer") {
    return {
      source: "simulation",
      craftTitle: finalTitle,
      material,
      category,
      categoryLabel: chosen.categoryLabel,
      difficulty: chosen.difficulty,
      estimatedMinutes: chosen.estimatedMinutes,
      bonusPoints: 40,
      savedWeightKg: 0.65,
      modelPreset: preset,
      toolsAndMaterials: [
        "Gunting / Cutter Tajam",
        "Penggaris Besi 30 cm",
        "Lem Kertas / Selotip Kraft",
        "Pensil Penanda Pola",
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Tandai Pola & Potong Alas Ganda",
          description:
            "Pastikan bahan kering bersih, ukur alas 18×12 cm dan dinding belakang lalu potong rapi mengikuti Garis Potong AR.",
          highlightPart: "base",
          cutLineLabel: "Garis Potong AR • Alas & Dinding 18 cm",
        },
        {
          stepNumber: 2,
          title: "Buat Celah Pengunci & Sekat Tengah",
          description:
            "Ukur celah saling kunci selebar ketebalan bahan agar sekat kompartemen berdiri kokoh tanpa bergeser.",
          highlightPart: "dividers",
        },
        {
          stepNumber: 3,
          title: "Rakit Dinding Samping & Bibit Kunci",
          description:
            "Masukkan panel kiri-kanan serta bibir depan ke celah pengunci hingga membentuk struktur kompartemen yang rapi.",
          highlightPart: "finish",
        },
        {
          stepNumber: 4,
          title: "Haluskan Tepi & Susun Alat Tulis",
          description:
            "Lapisi seluruh sambungan tepi dengan selotip kertas kraft agar awet digunakan di meja belajar atau kelas.",
          highlightPart: "finish",
        },
      ],
    };
  }

  if (preset === "tin_can_craft") {
    return {
      source: "simulation",
      craftTitle: finalTitle,
      material,
      category,
      categoryLabel: chosen.categoryLabel,
      difficulty: chosen.difficulty,
      estimatedMinutes: chosen.estimatedMinutes,
      bonusPoints: 40,
      savedWeightKg: 0.3,
      modelPreset: preset,
      toolsAndMaterials: [
        "Tang Pipih",
        "Paku Kecil & Palu",
        "Tali Rami / Selotip Kain",
        "Kuas & Cat Akrilik / Kertas Kraft",
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Bilas Bersih & Tandai Garis Potong AR",
          description:
            "Cuci bersih wadah, keringkan sempurna, dan tandai area pemotongan / pelubangan sesuai Garis Potong AR.",
          highlightPart: "body",
          cutLineLabel: "Garis Potong AR • Bibir & Slot Atas",
        },
        {
          stepNumber: 2,
          title: "Amankan Tepi Tajam dengan Tang & Tali",
          description:
            "Tekan lipatan pinggiran ke arah dalam lalu balut bibir atas memakai lilitan tali rami atau selotip tebal.",
          highlightPart: "rim",
        },
        {
          stepNumber: 3,
          title: "Lubangi Penutup / Pola Sirkulasi",
          description:
            "Gunakan paku kecil untuk membuat lubang celengan atau ventilasi dekoratif secara simetris.",
          highlightPart: "lid",
        },
        {
          stepNumber: 4,
          title: "Pasang Balutan Estetik & Kunci Penutup",
          description:
            "Tempelkan sabuk label target atau dekorasi ramah lingkungan hingga siap digunakan sehari-hari.",
          highlightPart: "lid",
        },
      ],
    };
  }

  if (preset === "ecobrick_module") {
    return {
      source: "simulation",
      craftTitle: finalTitle,
      material,
      category,
      categoryLabel: chosen.categoryLabel,
      difficulty: chosen.difficulty,
      estimatedMinutes: chosen.estimatedMinutes,
      bonusPoints: 40,
      savedWeightKg: 0.45,
      modelPreset: preset,
      toolsAndMaterials: [
        "Gunting / Cutter Presisi",
        "Lampu LED Kawat USB Hemat Daya",
        "Kertas Kalkir / Kain Katun Tipis",
        "Lem Tembak / Perekat Bening",
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Lepas Label & Potong Sepertiga Leher",
          description:
            "Bersihkan permukaan bahan hingga bening tanpa sisa perekat, lalu tandai Garis Potong AR untuk bukaan diffuser.",
          highlightPart: "cut_sachet",
          cutLineLabel: "Garis Potong AR • Leher 1/3 Atas",
        },
        {
          stepNumber: 2,
          title: "Sisipkan Lapisan Diffuser Cahaya",
          description:
            "Gulung kertas kalkir atau pola geometris tipis ke bagian dalam silinder agar pendar cahaya menyebar lembut.",
          highlightPart: "pack_bottle",
        },
        {
          stepNumber: 3,
          title: "Pasang Rangkaian Lampu LED USB",
          description:
            "Atur untaian LED di inti wadah dan keluarkan ujung kabel melalui celah tutup yang sudah dilubangi rapi.",
          highlightPart: "cap_seal",
        },
        {
          stepNumber: 4,
          title: "Tutup Rapat & Uji Pencahayaan Meja",
          description:
            "Kunci tutup penahan, uji nyala lampu hangat, dan tempatkan di sudut meja belajar Anda.",
          highlightPart: "cap_seal",
        },
      ],
    };
  }

  // Default: pet_hydroponic (4 steps)
  return {
    source: "simulation",
    craftTitle: finalTitle,
    material,
    category,
    categoryLabel: chosen.categoryLabel,
    difficulty: chosen.difficulty,
    estimatedMinutes: chosen.estimatedMinutes,
    bonusPoints: 40,
    savedWeightKg: 0.35,
    modelPreset: "pet_hydroponic",
    toolsAndMaterials: [
      "Gunting / Cutter",
      "Sumbu Kain Flanel / Katun",
      "Solder / Paku Kecil",
      "Cocopeat & Bibit Kangkung/Sawi",
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Potong Botol Mengikuti Garis Potong AR",
        description:
          "Bilas botol PET 2x hingga bersih, lalu potong lurus di sepertiga bagian atas (sekitar 8 cm dari bahu botol).",
        highlightPart: "cut_line",
        cutLineLabel: "Garis Potong AR • Sepertiga Atas Botol",
      },
      {
        stepNumber: 2,
        title: "Lubangi Tutup & Pasang Sumbu Kapiler",
        description:
          "Buat lubang kecil pada tutup botol dengan paku hangat/solder, lalu selipkan kain flanel sebagai sumbu kapiler air.",
        highlightPart: "wick_water",
      },
      {
        stepNumber: 3,
        title: "Isi Tabung Bawah & Balikkan Corong Pot",
        description:
          "Tuang air bersih secukupnya ke tabung reservoir bawah, lalu posisikan bagian atas botol secara terbalik di atasnya.",
        highlightPart: "wick_water",
      },
      {
        stepNumber: 4,
        title: "Masukkan Media Cocopeat & Bibit Hijau",
        description:
          "Isi corong dengan sekam bakar/cocopeat lembap, tanam bibit kangkung atau sawi, lalu letakkan di area terang.",
        highlightPart: "soil_plant",
      },
    ],
  };
}

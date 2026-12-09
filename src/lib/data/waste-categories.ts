import type { WasteCategoryDefinition } from "@/lib/types";

export const WASTE_CATEGORIES: WasteCategoryDefinition[] = [
  {
    id: "cat-organik",
    stream: "organik",
    label: "Organik & Kompos",
    shortLabel: "Organik",
    hexColor: "#15803D",
    description:
      "Sampah mudah terurai dari dapur rumah tangga, sisa buah kantin sekolah, dan daun gugur halaman.",
    examples: [
      "Sisa sayur & buah kantin",
      "Daun kering halaman sekolah",
      "Ampas kopi / teh tanpa plastik",
    ],
    contaminationRule:
      "Pastikan tidak tercampur karet gelang, tusuk sate berplastik, atau kemasan sachet.",
    greenPointsPerKg: 15,
    disposalAction:
      "Olah di komposter Takakura sekolah, lubang biopori, atau setor ke TPS3R unit maggot.",
  },
  {
    id: "cat-anorganik",
    stream: "anorganik",
    label: "Anorganik Bernilai",
    shortLabel: "Anorganik",
    hexColor: "#D97706",
    description:
      "Material layak daur ulang dalam kondisi bersih dan kering untuk disalurkan ke Bank Sampah Bantul.",
    examples: [
      "Botol PET air mineral bersih",
      "Kardus & buku tulis bekas kering",
      "Kaleng minuman aluminium",
    ],
    contaminationRule:
      "Wajib bebas sisa kuah, minyak goreng, dan cairan manis agar tidak ditolak Bank Sampah.",
    greenPointsPerKg: 30,
    disposalAction:
      "Bilas dan keringkan, lalu setor ke Bank Sampah terdekat atau olah di Studio 3D.",
  },
  {
    id: "cat-residu",
    stream: "residu",
    label: "Residu Terkontaminasi",
    shortLabel: "Residu",
    hexColor: "#DC2626",
    description:
      "Sampah bernoda minyak membandel, kemasan berlapis foil kotor, atau material yang tidak dapat didaur ulang.",
    examples: [
      "Kertas nasi berminyak / berkuah",
      "Sachet multilayer kotor",
      "Tisu bekas makan & stirofoam kotor",
    ],
    contaminationRule:
      "Jangan digabung dengan botol atau kardus bersih karena merusak nilai satu kantong pilahan.",
    greenPointsPerKg: 0,
    disposalAction:
      "Pisahkan ketat dari aliran daur ulang; tekan volumenya agar beban pengangkutan minim.",
  },
];

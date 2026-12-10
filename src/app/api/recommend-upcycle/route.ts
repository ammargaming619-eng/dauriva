import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  BASE_MODEL_SLUGS,
  VISUAL_STYLE_MODES,
  type BaseModelSlug,
  type RecommendUpcycleRequest,
  type RecommendUpcycleResponse,
  type RecommendUpcycleStep,
  type UpcycleRecommendation,
  type VisualStyleMode,
  type VisualVariant,
} from "@/lib/types";

export type {
  BaseModelSlug,
  RecommendUpcycleRequest,
  RecommendUpcycleResponse,
  RecommendUpcycleStep,
  UpcycleRecommendation,
  VisualStyleMode,
  VisualVariant,
};

const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const MODEL_CANDIDATES = Array.from(
  new Set([DEFAULT_GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
);

const RECOMMEND_UPCYCLE_SCHEMA = {
  type: "object",
  properties: {
    riva_summary: { type: "string" },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          kategori: { type: "string" },
          judul: { type: "string" },
          deskripsi: { type: "string" },
          alat_terpakai: {
            type: "array",
            items: { type: "string" },
          },
          badge_kecocokan: { type: "string" },
          estimasi_waktu: { type: "string" },
          poin_hijau: { type: "number" },
          base_model_slug: {
            type: "string",
            enum: [...BASE_MODEL_SLUGS],
          },
          visual_variant: {
            type: "object",
            properties: {
              style_mode: {
                type: "string",
                enum: [...VISUAL_STYLE_MODES],
              },
              primary_color: { type: "string" },
              show_accessories: { type: "boolean" },
            },
            required: ["style_mode", "primary_color", "show_accessories"],
          },
          steps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                step_number: { type: "number" },
                title: { type: "string" },
                instruction: { type: "string" },
                tool_tip: { type: "string" },
                focus_part: { type: "string" },
              },
              required: [
                "step_number",
                "title",
                "instruction",
                "tool_tip",
                "focus_part",
              ],
            },
          },
        },
        required: [
          "id",
          "kategori",
          "judul",
          "deskripsi",
          "alat_terpakai",
          "badge_kecocokan",
          "estimasi_waktu",
          "poin_hijau",
          "base_model_slug",
          "visual_variant",
          "steps",
        ],
      },
    },
  },
  required: ["riva_summary", "recommendations"],
};

const SYSTEM_INSTRUCTION = [
  "Anda adalah Riva, asisten daur ulang cerdas dari platform DAURIVA.",
  "Tugas Anda adalah menyusun 3 hingga 4 rekomendasi proyek daur ulang kreatif yang paling aplikatif berdasarkan jenis sampah, kategori fungsi pilihan pengguna, alat/bahan yang tersedia di rumah, serta catatan tambahan.",
  "ATURAN KETAT:",
  "1) Saat skipFilter=false, DILARANG KERAS merekomendasikan karya yang membutuhkan alat atau bahan di luar daftar availableTools dan customNotes.",
  "2) Jika pengguna TIDAK memiliki lem ('Lem Tembak / Lem'), WAJIB gunakan teknik sambungan tanpa lem seperti selip/slot pengunci, lipat silang, kait bibir potongan, atau ikat tali/pita (jika tali tersedia), dan berikan badge seperti 'Tanpa Lem'.",
  "3) Jangan pernah menyarankan proyek lampu LED jika 'Lampu LED Kecil' tidak ada dalam availableTools atau customNotes (kecuali skipFilter=true).",
  "4) Prioritaskan ide yang sesuai dengan category pilihan pengguna. Jika category='Semua Fungsi' atau skipFilter=true, berikan variasi 4 kategori fungsi berbeda.",
  "5) Setiap rekomendasi WAJIB dipetakan ke salah satu base_model_slug berikut: 'botol-organizer', 'botol-hidroponik', 'botol-lampu-faset', 'kardus-stand', 'kaleng-dekorasi', atau 'custom-blueprint' (gunakan 'custom-blueprint' hanya jika bentuk karya tidak cocok dengan 5 model dasar lainnya).",
  "6) Atur visual_variant: style_mode ('natural' untuk gaya polos/transparan, 'painted_decor' untuk bermotif cat/spidol, 'hydroponic' untuk tanaman/sumbu air, 'glow_lamp' untuk lampu LED), primary_color (kode hex warna valid seperti '#10B981'), dan show_accessories (boolean).",
  "7) Setiap rekomendasi WAJIB memiliki 4 langkah perakitan (steps) berbahasa Indonesia yang jelas, aman, dan menyebut cara memakai alat pengguna pada tool_tip.",
  "8) DILARANG KERAS menyebut Rupiah, Rp, atau uang tunai; gunakan hanya poin_hijau antara 25 hingga 50.",
].join("\n");

function stripRupiah(text: string): string {
  return text.replace(/rp\.?\s?[\d.,]+(\s*\/\s*kg)?/gi, "Poin Hijau").trim();
}

function normalizeHexColor(value: unknown, fallback = "#10B981"): string {
  if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function hasTool(
  tools: string[],
  customNotes: string,
  keywords: string[]
): boolean {
  const joined = `${tools.join(" ")} ${customNotes}`.toLowerCase();
  return keywords.some((kw) => joined.includes(kw));
}

interface CandidateTemplate {
  id: string;
  materialGroup: "pet" | "kardus" | "kaleng" | "kaca";
  kategori: string;
  judul: string;
  deskripsi: string;
  requiresLed?: boolean;
  requiresPaint?: boolean;
  requiresTie?: boolean;
  preferNoGlueBadge?: boolean;
  estimasi_waktu: string;
  poin_hijau: number;
  base_model_slug: BaseModelSlug;
  visual_variant: VisualVariant;
  buildSteps: (opts: {
    hasGlue: boolean;
    hasCutter: boolean;
    hasPaint: boolean;
    hasTie: boolean;
    cutterTool: string;
  }) => RecommendUpcycleStep[];
}

const CANDIDATE_CATALOG: CandidateTemplate[] = [
  {
    id: "pet-organizer-selip",
    materialGroup: "pet",
    kategori: "Alat Fungsional",
    judul: "Organizer Meja Modular Tanpa Lem",
    deskripsi:
      "Wadah alat tulis dan kabel dengan bibir lipat rapi yang kokoh disusun berdampingan.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "botol-organizer",
    visual_variant: {
      style_mode: "natural",
      primary_color: "#38BDF8",
      show_accessories: true,
    },
    buildSteps: ({ hasGlue, hasPaint, hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Bilas & Tandai Tinggi Wadah",
        instruction:
          "Cuci botol PET hingga kering, lalu tandai batas potong setinggi 11 cm dari dasar botol.",
        tool_tip: `Gunakan ${hasPaint ? "spidol" : "ujung " + cutterTool.toLowerCase()} untuk garis batas melingkar.`,
        focus_part: "bottom",
      },
      {
        step_number: 2,
        title: "Potong Melingkar Rapi",
        instruction:
          "Potong badan botol mengikuti garis batas agar permukaan bibir wadah rata.",
        tool_tip: `Potong perlahan memakai ${cutterTool} agar tangan tetap aman.`,
        focus_part: "cut_line",
      },
      {
        step_number: 3,
        title: "Lipat Bibir Pengaman Tepi",
        instruction:
          "Buat sayatan kecil 1 cm di bibir potongan lalu lipat ke arah dalam supaya tepi plastik tumpul dan kokoh.",
        tool_tip: "Tekan lipatan keliling dengan jari tanpa perlu lem tambahan.",
        focus_part: "mid",
      },
      {
        step_number: 4,
        title: "Gabung Kompartemen Meja",
        instruction: hasGlue
          ? "Rekatkan dua tabung wadah dengan lem tipis di sisi tengah lalu susun pulpen dan penggaris."
          : hasTie
            ? "Ikat dua tabung wadah secara berdampingan menggunakan tali atau pita di bagian tengah."
            : "Potong celah kait kecil 2 cm di sisi dua tabung lalu selipkan saling mengunci tanpa lem.",
        tool_tip: hasGlue
          ? "Oleskan lem secukupnya pada bidang temu."
          : hasTie
            ? "Simpul tali dengan kencang agar kompartemen stabil."
            : "Teknik selip silang menjaga wadah tetap menyatu tanpa lem.",
        focus_part: "top",
      },
    ],
  },
  {
    id: "pet-hidroponik-sumbu",
    materialGroup: "pet",
    kategori: "Kebun & Hidroponik",
    judul: "Pot Hidroponik Self-Watering Sistem Sumbu",
    deskripsi:
      "Pot dua tingkat terbalik dengan aliran air kapiler otomatis untuk tanaman sayur atau herbal.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 45,
    base_model_slug: "botol-hidroponik",
    visual_variant: {
      style_mode: "hydroponic",
      primary_color: "#10B981",
      show_accessories: true,
    },
    buildSteps: ({ hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Botol Jadi Dua Bagian",
        instruction:
          "Potong botol PET di sepertiga atas tepat di bawah bahu botol untuk memisahkan corong dan tabung bawah.",
        tool_tip: `Gunakan ${cutterTool} secara hati-hati mengikuti Garis Potong AR.`,
        focus_part: "cut_line",
      },
      {
        step_number: 2,
        title: "Siapkan Lubang Sumbu Tutup",
        instruction:
          "Lubangi bagian tengah tutup botol secukupnya untuk jalur sumbu kapiler.",
        tool_tip: hasTie
          ? "Masukkan potongan tali/kain katun melewati lubang tutup sebagai sumbu."
          : `Buat lubang silang kecil memakai ujung ${cutterTool.toLowerCase()} untuk menyisipkan kain perca/tisu tebal.`,
        focus_part: "mid",
      },
      {
        step_number: 3,
        title: "Isi Air & Balikkan Corong",
        instruction:
          "Isi tabung bawah dengan air bersih setinggi setengah botol, lalu balik corong atas bertumpu rapat di mulut tabung.",
        tool_tip: "Konstruksi corong terbalik mengunci alami tanpa perlu lem.",
        focus_part: "bottom",
      },
      {
        step_number: 4,
        title: "Tanam Bibit & Media",
        instruction:
          "Masukkan media tanam lembap ke corong atas dan tanam bibit kangkung, sawi, atau sirih gading.",
        tool_tip: "Pastikan ujung sumbu menyentuh air di reservoir bawah.",
        focus_part: "top",
      },
    ],
  },
  {
    id: "pet-vas-motif",
    materialGroup: "pet",
    kategori: "Hiasan & Dekorasi",
    judul: "Vas Bunga Faset Geometris Bermotif",
    deskripsi:
      "Vas meja berpotongan simetris dengan aksen dekoratif estetik untuk sudut ruang belajar.",
    requiresPaint: true,
    estimasi_waktu: "20 Menit",
    poin_hijau: 40,
    base_model_slug: "botol-lampu-faset",
    visual_variant: {
      style_mode: "painted_decor",
      primary_color: "#F59E0B",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Leher & Bentuk Kelopak",
        instruction:
          "Potong bagian leher botol lalu gunting keliling bibir atas menjadi strip selebar 1,5 cm sepanjang 4 cm.",
        tool_tip: `Rapikan potongan melengkung menggunakan ${cutterTool}.`,
        focus_part: "cut_line",
      },
      {
        step_number: 2,
        title: "Lipat Anyaman Bibir Vas",
        instruction:
          "Tekuk dan selipkan setiap strip bergantian membentuk tepi anyaman kokoh tanpa lem.",
        tool_tip: "Tekan pangkal lipatan agar bentuk kelopak tetap mekar.",
        focus_part: "top",
      },
      {
        step_number: 3,
        title: "Hias Motif Warna & Pola",
        instruction: hasPaint
          ? "Gambar pola geometris atau kelopak bunga di dinding luar botol menggunakan cat atau spidol permanen."
          : "Beri aksen guratan pola geometris ringan di bagian luar botol.",
        tool_tip: hasPaint
          ? "Tunggu tinta/cat mengering 5 menit sebelum disentuh."
          : "Gunakan pola simetris agar pantulan cahaya tampak rapi.",
        focus_part: "mid",
      },
      {
        step_number: 4,
        title: "Tambahkan Pita & Pajang",
        instruction: hasTie
          ? "Ikatkan tali atau pita di lekukan pinggang vas sebagai sentuhan akhir."
          : "Isi sedikit kerikil pemberat di dasar agar vas berdiri stabil di meja.",
        tool_tip: hasTie
          ? "Ikat simpul pita sederhana di bagian tengah."
          : "Susun bunga kering atau ranting hias ke dalam vas.",
        focus_part: "bottom",
      },
    ],
  },
  {
    id: "pet-lampu-faset-led",
    materialGroup: "pet",
    kategori: "Hiasan & Dekorasi",
    judul: "Lampu Tidur Faset Cahaya LED",
    deskripsi:
      "Lentera meja bercahaya hangat dari potongan botol bening dengan modul LED hemat daya.",
    requiresLed: true,
    estimasi_waktu: "20 Menit",
    poin_hijau: 45,
    base_model_slug: "botol-lampu-faset",
    visual_variant: {
      style_mode: "glow_lamp",
      primary_color: "#FBBF24",
      show_accessories: true,
    },
    buildSteps: ({ hasGlue, hasPaint, cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Celah Difusi Cahaya",
        instruction:
          "Potong bagian dasar atau buat jendela faset vertikal simetris pada badan botol bening.",
        tool_tip: `Gunakan ${cutterTool} untuk sayatan vertikal yang rapi.`,
        focus_part: "cut_line",
      },
      {
        step_number: 2,
        title: "Pasang Diffuser Dalam",
        instruction: hasPaint
          ? "Warnai tipis sisi dalam dengan spidol/cat warna hangat agar pendar lampu lembut."
          : "Lipat kerucut bagian atas botol ke dalam untuk memantulkan cahaya LED.",
        tool_tip: "Pastikan permukaan dalam kering sebelum memasukkan LED.",
        focus_part: "mid",
      },
      {
        step_number: 3,
        title: "Sisipkan Modul Lampu LED",
        instruction:
          "Masukkan untaian atau modul Lampu LED Kecil dari celah bawah dan selipkan saklar pada lekukan tutup.",
        tool_tip: hasGlue
          ? "Fiksasi posisi dudukan baterai di dasar dengan sedikit lem."
          : "Jepit posisi dudukan LED pada lekukan tutup botol tanpa lem.",
        focus_part: "bottom",
      },
      {
        step_number: 4,
        title: "Kunci Penutup & Uji Cahaya",
        instruction:
          "Tutup kembali bagian atas botol hingga rapat dan nyalakan LED di ruang redup.",
        tool_tip: "Potongan bibir saling selip menjaga kap lampu tetap rapat.",
        focus_part: "top",
      },
    ],
  },
  {
    id: "pet-edukasi-takaran",
    materialGroup: "pet",
    kategori: "Kriya & Edukasi",
    judul: "Corong & Gelas Takar Skala Sains",
    deskripsi:
      "Set alat bantu praktikum dan dapur: corong tuang + gelas ukur berpenanda volume rapi.",
    preferNoGlueBadge: true,
    estimasi_waktu: "10 Menit",
    poin_hijau: 35,
    base_model_slug: "botol-organizer",
    visual_variant: {
      style_mode: "natural",
      primary_color: "#10B981",
      show_accessories: false,
    },
    buildSteps: ({ hasPaint, cutterTool }) => [
      {
        step_number: 1,
        title: "Tandai Garis Potong Tengah",
        instruction:
          "Ukur batas sepertiga atas botol PET untuk memisahkan bagian corong dan wadah ukur.",
        tool_tip: `Tandai sekeliling botol memakai ${hasPaint ? "spidol" : "ujung " + cutterTool.toLowerCase()}.`,
        focus_part: "cut_line",
      },
      {
        step_number: 2,
        title: "Potong Menjadi Corong & Gelas",
        instruction:
          "Potong mengikuti garis sehingga bagian atas menjadi corong dan bagian bawah menjadi gelas.",
        tool_tip: `Gunakan ${cutterTool} dengan gerakan memutar stabil.`,
        focus_part: "mid",
      },
      {
        step_number: 3,
        title: "Beri Skala Ukur",
        instruction: hasPaint
          ? "Tuliskan garis takaran 100 ml, 200 ml, dan 300 ml pada sisi luar gelas memakai spidol."
          : "Buat takik penanda ketinggian volume tiap 5 cm pada bibir penggaris/potongan.",
        tool_tip: "Gunakan tutup botol sebagai referensi takar dasar.",
        focus_part: "bottom",
      },
      {
        step_number: 4,
        title: "Rapikan Tepi & Uji Tuang",
        instruction:
          "Lipat halus tepi potongan ke dalam lalu uji corong untuk menuang air atau biji kompos.",
        tool_tip: "Tidak memerlukan lem sama sekali.",
        focus_part: "top",
      },
    ],
  },
  {
    id: "kardus-stand-hp",
    materialGroup: "kardus",
    kategori: "Alat Fungsional",
    judul: "Stand HP & Tablet Lipat Tanpa Lem",
    deskripsi:
      "Penyangga ponsel dan buku belajar sistem selip-slot yang kokoh dan bisa dilipat rata.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "kardus-stand",
    visual_variant: {
      style_mode: "natural",
      primary_color: "#D97706",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Dua Panel Penyangga",
        instruction:
          "Potong dua lembar kardus berbentuk segitiga siku dengan penyangga kait bawah selebar 9 cm.",
        tool_tip: `Gunakan ${cutterTool} mengikuti Garis Potong AR agar tepi lurus.`,
        focus_part: "base",
      },
      {
        step_number: 2,
        title: "Buat Celah Kunci Silang",
        instruction:
          "Potong celah vertikal selebar ketebalan kardus (3–4 mm) di bagian tengah masing-masing panel.",
        tool_tip: "Pastikan celah tidak terlalu longgar agar dudukan kokoh.",
        focus_part: "dividers",
      },
      {
        step_number: 3,
        title: "Rakit Sistem Selip Silang",
        instruction:
          "Selipkan panel belakang dan panel depan hingga saling mengunci kuat tanpa setetes lem pun.",
        tool_tip: "Tekan perlahan sampai kedua sisi rata dengan permukaan meja.",
        focus_part: "finish",
      },
      {
        step_number: 4,
        title: "Finishing Motif & Uji Beban",
        instruction: hasPaint
          ? "Hias sisi samping dengan spidol atau cat agar tampil estetik di meja belajar."
          : "Rapikan sudut penyangga dan uji kemiringan layar ponsel atau tablet.",
        tool_tip: "Dapat dibongkar-pasang dan disimpan rata di dalam tas.",
        focus_part: "finish",
      },
    ],
  },
  {
    id: "kardus-kotak-semai",
    materialGroup: "kardus",
    kategori: "Kebun & Hidroponik",
    judul: "Kotak Semai Sekat Biodegradable",
    deskripsi:
      "Tray pembibitan bersekat sistem slot yang ramah tanah untuk menyemai bibit sayuran.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "kardus-stand",
    visual_variant: {
      style_mode: "hydroponic",
      primary_color: "#15803D",
      show_accessories: true,
    },
    buildSteps: ({ cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Alas & Dinding Keliling",
        instruction:
          "Buat persegi alas 20×15 cm dan empat strip dinding tinggi 6 cm dengan lidah pengunci di ujungnya.",
        tool_tip: `Gunakan ${cutterTool} untuk memotong kardus kering.`,
        focus_part: "base",
      },
      {
        step_number: 2,
        title: "Susun Sekat Kisi Silang",
        instruction:
          "Potong celah setengah tinggi pada 3 bilah kardus lalu rakit menyilang membentuk 6 kotak semai.",
        tool_tip: "Sistem selip membuat sekat stabil tanpa lem kimia.",
        focus_part: "dividers",
      },
      {
        step_number: 3,
        title: "Kunci Dinding Tray",
        instruction:
          "Lipat dinding keliling dan masukkan lidah pengunci ke celah sudut tray.",
        tool_tip: "Lubangi kecil alas tiap kotak untuk drainase air.",
        focus_part: "finish",
      },
      {
        step_number: 4,
        title: "Isi Media & Tabur Benih",
        instruction:
          "Isi setiap kompartemen dengan kompos tipis lalu taburkan benih kangkung atau bayam.",
        tool_tip: "Saat bibit tumbuh, kotak kardus ikut terurai alami di tanah.",
        focus_part: "finish",
      },
    ],
  },
  {
    id: "kardus-lampion-geometris",
    materialGroup: "kardus",
    kategori: "Hiasan & Dekorasi",
    judul: "Kap Lampu Kisi Kardus Minimalis",
    deskripsi:
      "Lampion kisi geometris bertumpuk yang memancarkan siluet cahaya hangat dari Lampu LED.",
    requiresLed: true,
    estimasi_waktu: "25 Menit",
    poin_hijau: 45,
    base_model_slug: "kardus-stand",
    visual_variant: {
      style_mode: "glow_lamp",
      primary_color: "#F59E0B",
      show_accessories: true,
    },
    buildSteps: ({ hasGlue, hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Potong Cincin Kisi Kardus",
        instruction:
          "Potong 6–8 bilah atau cincin kardus berpola gelombang untuk ruang keluar cahaya.",
        tool_tip: `Gunakan ${cutterTool} agar garis potong kisi seragam.`,
        focus_part: "base",
      },
      {
        step_number: 2,
        title: "Tumpuk Struktur Kisi",
        instruction: hasGlue
          ? "Susun dan rekatkan tiap cincin kisi secara berselang-seling dengan lem."
          : hasTie
            ? "Ikat vertikal keempat sudut tumpukan kisi menggunakan tali/pita melalui lubang sudut."
            : "Buat pasak strip kardus vertikal dan selipkan ke slot di tiap lapisan kisi.",
        tool_tip: hasGlue
          ? "Tunggu lem kering sebelum memasang lampu."
          : "Susunan pasak/ikat menjaga kisi kuat tanpa lem.",
        focus_part: "dividers",
      },
      {
        step_number: 3,
        title: "Pasang Lampu LED Kecil di Inti",
        instruction:
          "Letakkan Lampu LED Kecil bertenaga baterai/USB di tengah rongga alas kardus.",
        tool_tip: "Gunakan hanya LED dingin/baterai, jangan lampu pijar panas.",
        focus_part: "finish",
      },
      {
        step_number: 4,
        title: "Tutup Puncak & Uji Siluet",
        instruction:
          "Pasang kisi penutup atas dan nyalakan LED untuk melihat pola cahaya di dinding.",
        tool_tip: "Cocok sebagai hiasan meja belajar hemat energi.",
        focus_part: "finish",
      },
    ],
  },
  {
    id: "kaleng-wadah-dekor",
    materialGroup: "kaleng",
    kategori: "Alat Fungsional",
    judul: "Wadah Alat Tulis Industrial Rapi",
    deskripsi:
      "Organizer meja dari kaleng bersih dengan pelindung bibir aman dan balutan motif rapi.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "kaleng-dekorasi",
    visual_variant: {
      style_mode: "painted_decor",
      primary_color: "#10B981",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Cuci Bersih & Keringkan Kaleng",
        instruction:
          "Lepas label kertas kaleng, bilas bagian dalam hingga bebas residu, dan keringkan sempurna.",
        tool_tip: "Pastikan tidak ada bagian tajam yang mencuat di bibir kaleng.",
        focus_part: "body",
      },
      {
        step_number: 2,
        title: "Amankan Bibir Atas Kaleng",
        instruction: hasTie
          ? "Lilitkan tali atau pita di sepanjang bibir atas kaleng agar nyaman dan aman saat disentuh."
          : "Buat sabuk pelindung dari lipatan kertas/kardus tipis dan selipkan melingkari bibir atas.",
        tool_tip: hasTie
          ? "Ikat simpul mati rapi di sisi belakang kaleng."
          : `Potong sabuk pelindung selebar 2 cm memakai ${cutterTool}.`,
        focus_part: "rim",
      },
      {
        step_number: 3,
        title: "Hias Dinding Luar Kaleng",
        instruction: hasPaint
          ? "Beri pola garis atau ikon daun pada badan kaleng memakai cat atau spidol."
          : "Beri pola lilitan sabuk label identitas kelas atau meja.",
        tool_tip: "Biarkan permukaan kering sebelum diisi barang.",
        focus_part: "body",
      },
      {
        step_number: 4,
        title: "Susun Alat Tulis",
        instruction:
          "Masukkan gunting, kuas, spidol, dan penggaris ke dalam wadah kaleng di meja belajar.",
        tool_tip: "Bobot kaleng menjaga wadah tidak mudah terguling.",
        focus_part: "lid",
      },
    ],
  },
  {
    id: "kaleng-pot-herbal",
    materialGroup: "kaleng",
    kategori: "Kebun & Hidroponik",
    judul: "Pot Gantung Herbal & Sukulen",
    deskripsi:
      "Pot taman vertikal ramah lingkungan dari kaleng bersih untuk daun mint atau sukulen.",
    requiresTie: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "kaleng-dekorasi",
    visual_variant: {
      style_mode: "hydroponic",
      primary_color: "#22C55E",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, cutterTool }) => [
      {
        step_number: 1,
        title: "Buat Lubang Drainase & Gantung",
        instruction:
          "Buat 3 lubang kecil di dasar kaleng untuk aliran air dan 2 lubang di sisi atas untuk gantungan.",
        tool_tip: `Gunakan ujung ${cutterTool.toLowerCase()} atau paku kecil dengan hati-hati.`,
        focus_part: "body",
      },
      {
        step_number: 2,
        title: "Pasang Tali Gantung Kuat",
        instruction:
          "Masukkan tali atau pita ke kedua lubang sisi atas dan buat simpul gantungan seimbang.",
        tool_tip: "Tarik kedua sisi tali untuk memastikan pot tidak miring.",
        focus_part: "rim",
      },
      {
        step_number: 3,
        title: "Hias Bagian Luar Pot",
        instruction: hasPaint
          ? "Warnai badan kaleng dengan motif segar menggunakan cat atau spidol."
          : "Lapisi lekukan luar dengan balutan tali melingkar di bagian atas.",
        tool_tip: "Beri jarak aman di bawah lubang gantung.",
        focus_part: "body",
      },
      {
        step_number: 4,
        title: "Isi Media Tanam & Bibit",
        instruction:
          "Tambahkan kerikil kecil di dasar, masukkan tanah kompos, dan tanam bibit mint atau sukulen.",
        tool_tip: "Gantung di pagar kelas atau teras yang mendapat sinar pagi.",
        focus_part: "lid",
      },
    ],
  },
  {
    id: "kaleng-lampion-led",
    materialGroup: "kaleng",
    kategori: "Hiasan & Dekorasi",
    judul: "Lentera Kaleng Bintang LED",
    deskripsi:
      "Lampion dekoratif dengan pendar cahaya lembut dari Lampu LED Kecil di dalam kaleng.",
    requiresLed: true,
    estimasi_waktu: "20 Menit",
    poin_hijau: 45,
    base_model_slug: "kaleng-dekorasi",
    visual_variant: {
      style_mode: "glow_lamp",
      primary_color: "#FBBF24",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, cutterTool }) => [
      {
        step_number: 1,
        title: "Gambar Pola Cahaya",
        instruction: hasPaint
          ? "Tandai titik-titik pola bintang di sisi luar kaleng memakai spidol."
          : "Tentukan jarak pola titik cahaya simetris keliling badan kaleng.",
        tool_tip: "Beri jarak minimal 2 cm antar lubang agar dinding tetap kokoh.",
        focus_part: "body",
      },
      {
        step_number: 2,
        title: "Buat Bukaan Cahaya",
        instruction:
          "Lubangi titik-titik pola dengan hati-hati pada sisi dinding kaleng.",
        tool_tip: `Tekan perlahan dari luar ke dalam memakai ujung ${cutterTool.toLowerCase()} atau alat runcing.`,
        focus_part: "body",
      },
      {
        step_number: 3,
        title: "Rapikan Tepi Atas",
        instruction:
          "Pastikan bibir atas kaleng tertutup lipatan pelindung agar aman saat memasukkan lampu.",
        tool_tip: "Selalu periksa sisi dalam agar tidak ada tepi tajam.",
        focus_part: "rim",
      },
      {
        step_number: 4,
        title: "Masukkan Lampu LED Kecil",
        instruction:
          "Nyalakan Lampu LED Kecil dan letakkan di dasar kaleng untuk memancarkan pola bintang.",
        tool_tip: "Hanya gunakan LED baterai agar kaleng tetap dingin.",
        focus_part: "lid",
      },
    ],
  },
  {
    id: "kaleng-celengan-target",
    materialGroup: "kaleng",
    kategori: "Kriya & Edukasi",
    judul: "Celengan Target Tabungan Hijau",
    deskripsi:
      "Celengan edukatif kokoh untuk melatih kebiasaan menabung siswa tanpa perekat permanen.",
    preferNoGlueBadge: true,
    estimasi_waktu: "15 Menit",
    poin_hijau: 40,
    base_model_slug: "kaleng-dekorasi",
    visual_variant: {
      style_mode: "natural",
      primary_color: "#059669",
      show_accessories: true,
    },
    buildSteps: ({ hasPaint, hasTie, cutterTool }) => [
      {
        step_number: 1,
        title: "Siapkan Badan & Tutup Kaleng",
        instruction:
          "Cuci kering kaleng dan siapkan penutup atas (atau potongan kardus lingkaran berdiameter pas).",
        tool_tip: `Ukur tutup mengikuti lingkaran bibir kaleng memakai ${cutterTool}.`,
        focus_part: "body",
      },
      {
        step_number: 2,
        title: "Buat Celah Koin Rapi",
        instruction:
          "Potong celah memanjang ukuran 3,5×0,5 cm di bagian tengah penutup atas.",
        tool_tip: `Gunakan ${cutterTool} dengan potongan lurus pendek.`,
        focus_part: "lid",
      },
      {
        step_number: 3,
        title: "Kunci Tutup Tanpa Lem",
        instruction: hasTie
          ? "Kaitkan lidah tutup ke bibir kaleng lalu ikat sabuk tali melingkari leher kaleng."
          : "Buat 4 lidah lipat pada penutup kardus dan selipkan mengait rapat di bibir kaleng.",
        tool_tip: "Teknik kait lipat memudahkan membuka celengan saat target tercapai.",
        focus_part: "rim",
      },
      {
        step_number: 4,
        title: "Tulis Target Tabungan",
        instruction: hasPaint
          ? "Tulis target dan hias keliling badan celengan menggunakan spidol atau cat."
          : "Tempelkan sabuk kertas target di sekeliling badan celengan.",
        tool_tip: "Letakkan di meja belajar sebagai pengingat target harian.",
        focus_part: "body",
      },
    ],
  },
];

function detectMaterialGroup(
  detectedObject: string
): "pet" | "kardus" | "kaleng" | "kaca" {
  const m = detectedObject.toLowerCase();
  if (m.includes("kardus") || m.includes("karton") || m.includes("kotak")) {
    return "kardus";
  }
  if (m.includes("kaleng") || m.includes("aluminium") || m.includes("tin")) {
    return "kaleng";
  }
  if (m.includes("kaca")) return "kaca";
  return "pet";
}

function buildFallbackRecommendations(
  req: RecommendUpcycleRequest
): RecommendUpcycleResponse {
  const materialGroup = detectMaterialGroup(req.detectedObject);
  const tools = Array.isArray(req.availableTools) ? req.availableTools : [];
  const notes = (req.customNotes ?? "").trim();
  const skipFilter = Boolean(req.skipFilter);

  const hasGlue = hasTool(tools, notes, ["lem", "glue", "selotip", "lakban"]);
  const hasLed = hasTool(tools, notes, ["led", "lampu"]);
  const hasPaint = hasTool(tools, notes, ["cat", "spidol", "warna", "kuas"]);
  const hasTie = hasTool(tools, notes, ["tali", "pita", "benang", "rami"]);
  const hasCutter = hasTool(tools, notes, ["cutter", "pisau"]);
  const cutterTool = hasCutter ? "Cutter" : "Gunting";

  const targetGroup = materialGroup === "kaca" ? "pet" : materialGroup;
  let pool = CANDIDATE_CATALOG.filter((c) => c.materialGroup === targetGroup);

  if (!skipFilter) {
    const toolFiltered = pool.filter((c) => {
      if (c.requiresLed && !hasLed) return false;
      if (c.requiresTie && !hasTie) return false;
      return true;
    });
    if (toolFiltered.length > 0) {
      pool = toolFiltered;
    }
  }

  const normalizedCategory = req.category.trim().toLowerCase();
  if (
    !skipFilter &&
    normalizedCategory &&
    normalizedCategory !== "semua fungsi" &&
    normalizedCategory !== "semua"
  ) {
    const exactCat = pool.filter(
      (c) => c.kategori.toLowerCase() === normalizedCategory
    );
    const otherCat = pool.filter(
      (c) => c.kategori.toLowerCase() !== normalizedCategory
    );
    pool = [...exactCat, ...otherCat];
  }

  // Ensure at least 3 recommendations by pulling cross-material glueless functional items if needed
  if (pool.length < 3) {
    const extra = CANDIDATE_CATALOG.filter(
      (c) =>
        !pool.some((p) => p.id === c.id) &&
        (!c.requiresLed || hasLed || skipFilter)
    );
    pool = [...pool, ...extra];
  }

  const selected = pool.slice(0, 4);

  const recommendations: UpcycleRecommendation[] = selected.map((tpl) => {
    const usedTools: string[] = [];
    if (tools.length > 0 && !skipFilter) {
      usedTools.push(cutterTool);
      if (hasGlue && !tpl.preferNoGlueBadge) usedTools.push("Lem Tembak / Lem");
      if (hasPaint && (tpl.requiresPaint || tpl.visual_variant.style_mode === "painted_decor")) {
        usedTools.push("Cat / Spidol");
      }
      if (hasTie && (tpl.requiresTie || !hasGlue)) usedTools.push("Tali / Pita");
      if (hasLed && tpl.requiresLed) usedTools.push("Lampu LED Kecil");
    } else {
      usedTools.push(cutterTool);
      if (tpl.requiresLed) usedTools.push("Lampu LED Kecil");
      if (tpl.requiresPaint) usedTools.push("Cat / Spidol");
      if (tpl.requiresTie) usedTools.push("Tali / Pita");
    }

    const badge = skipFilter
      ? "Katalog Umum DAURIVA"
      : !hasGlue
        ? "Tanpa Lem • Sesuai Alatmu"
        : "100% Sesuai Alatmu";

    return {
      id: tpl.id,
      kategori: tpl.kategori,
      judul: tpl.judul,
      deskripsi: tpl.deskripsi,
      alat_terpakai: Array.from(new Set(usedTools)),
      badge_kecocokan: badge,
      estimasi_waktu: tpl.estimasi_waktu,
      poin_hijau: tpl.poin_hijau,
      base_model_slug: tpl.base_model_slug,
      visual_variant: tpl.visual_variant,
      steps: tpl.buildSteps({
        hasGlue,
        hasCutter,
        hasPaint,
        hasTie,
        cutterTool,
      }),
    };
  });

  const summary = skipFilter
    ? `Riva menyiapkan ${recommendations.length} ide umum terpopuler untuk ${req.detectedObject}. Pilih satu untuk langsung dirakit di Studio Daur 3D!`
    : !hasGlue
      ? `Siap! Karena kamu belum memiliki lem, Riva menyaring ${recommendations.length} ide ${req.detectedObject} memakai teknik sambungan selip/lipat (${tools.join(", ") || cutterTool}).`
      : `Riva mencocokkan ${recommendations.length} ide karya ${req.detectedObject} yang 100% bisa dibuat dengan alatmu (${tools.join(", ") || cutterTool}).`;

  return {
    source: "simulation",
    riva_summary: summary,
    recommendations,
  };
}

function sanitizeRecommendations(
  raw: unknown,
  fallback: RecommendUpcycleResponse
): UpcycleRecommendation[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback.recommendations;

  const slugSet = new Set<string>(BASE_MODEL_SLUGS);
  const styleSet = new Set<string>(VISUAL_STYLE_MODES);

  const sanitized = raw
    .slice(0, 4)
    .map((item, idx): UpcycleRecommendation | null => {
      const obj = item as Record<string, unknown>;
      const judul =
        typeof obj.judul === "string" && obj.judul.trim()
          ? stripRupiah(obj.judul)
          : "";
      if (!judul) return null;

      const rawSlug =
        typeof obj.base_model_slug === "string" ? obj.base_model_slug : "";
      const base_model_slug: BaseModelSlug = slugSet.has(rawSlug)
        ? (rawSlug as BaseModelSlug)
        : "custom-blueprint";

      const rawVariant = (obj.visual_variant ?? {}) as Record<string, unknown>;
      const rawStyle =
        typeof rawVariant.style_mode === "string" ? rawVariant.style_mode : "";
      const style_mode: VisualStyleMode = styleSet.has(rawStyle)
        ? (rawStyle as VisualStyleMode)
        : "natural";

      const visual_variant: VisualVariant = {
        style_mode,
        primary_color: normalizeHexColor(rawVariant.primary_color, "#10B981"),
        show_accessories:
          typeof rawVariant.show_accessories === "boolean"
            ? rawVariant.show_accessories
            : true,
      };

      const rawTools = Array.isArray(obj.alat_terpakai)
        ? obj.alat_terpakai.filter(
            (t): t is string => typeof t === "string" && t.trim().length > 0
          )
        : [];

      const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
      const steps: RecommendUpcycleStep[] = rawSteps
        .slice(0, 5)
        .map((st, sIdx) => {
          const sObj = st as Record<string, unknown>;
          return {
            step_number:
              typeof sObj.step_number === "number" ? sObj.step_number : sIdx + 1,
            title:
              typeof sObj.title === "string" && sObj.title.trim()
                ? stripRupiah(sObj.title)
                : `Langkah ${sIdx + 1}`,
            instruction:
              typeof sObj.instruction === "string" && sObj.instruction.trim()
                ? stripRupiah(sObj.instruction)
                : "Ikuti panduan perakitan dengan aman.",
            tool_tip:
              typeof sObj.tool_tip === "string" && sObj.tool_tip.trim()
                ? stripRupiah(sObj.tool_tip)
                : "Gunakan alat yang tersedia secara hati-hati.",
            focus_part:
              typeof sObj.focus_part === "string" && sObj.focus_part.trim()
                ? sObj.focus_part.trim()
                : "mid",
          };
        });

      const fbMatch = fallback.recommendations[idx] ?? fallback.recommendations[0]!;
      const rawPts =
        typeof obj.poin_hijau === "number" ? Math.round(obj.poin_hijau) : 40;

      return {
        id:
          typeof obj.id === "string" && obj.id.trim()
            ? obj.id.trim()
            : `rec-${idx + 1}`,
        kategori:
          typeof obj.kategori === "string" && obj.kategori.trim()
            ? stripRupiah(obj.kategori)
            : fbMatch.kategori,
        judul,
        deskripsi:
          typeof obj.deskripsi === "string" && obj.deskripsi.trim()
            ? stripRupiah(obj.deskripsi)
            : fbMatch.deskripsi,
        alat_terpakai: rawTools.length > 0 ? rawTools : fbMatch.alat_terpakai,
        badge_kecocokan:
          typeof obj.badge_kecocokan === "string" && obj.badge_kecocokan.trim()
            ? stripRupiah(obj.badge_kecocokan)
            : fbMatch.badge_kecocokan,
        estimasi_waktu:
          typeof obj.estimasi_waktu === "string" && obj.estimasi_waktu.trim()
            ? stripRupiah(obj.estimasi_waktu)
            : fbMatch.estimasi_waktu,
        poin_hijau: Math.max(25, Math.min(50, rawPts)),
        base_model_slug,
        visual_variant,
        steps: steps.length >= 3 ? steps : fbMatch.steps,
      };
    })
    .filter((item): item is UpcycleRecommendation => item !== null);

  return sanitized.length >= 2 ? sanitized : fallback.recommendations;
}

export async function POST(req: Request) {
  let body: Partial<RecommendUpcycleRequest> = {};
  try {
    body = (await req.json()) as Partial<RecommendUpcycleRequest>;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const requestPayload: RecommendUpcycleRequest = {
    detectedObject:
      typeof body.detectedObject === "string" && body.detectedObject.trim()
        ? body.detectedObject.trim()
        : "Botol Plastik PET",
    category:
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim()
        : "Semua Fungsi",
    availableTools: Array.isArray(body.availableTools)
      ? body.availableTools.filter(
          (t): t is string => typeof t === "string" && t.trim().length > 0
        )
      : ["Gunting"],
    customNotes:
      typeof body.customNotes === "string" ? body.customNotes.trim() : "",
    skipFilter: Boolean(body.skipFilter),
  };

  const fallback = buildFallbackRecommendations(requestPayload);

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(fallback);
  }

  const ai = new GoogleGenAI({ apiKey });
  const userPrompt = requestPayload.skipFilter
    ? [
        `Objek sampah terdeteksi: "${requestPayload.detectedObject}".`,
        "skipFilter=true: Berikan 4 ide karya daur ulang populer dari berbagai kategori fungsi (Alat Fungsional, Kebun & Hidroponik, Hiasan & Dekorasi, Kriya & Edukasi) beserta 4 langkah masing-masing.",
      ].join("\n")
    : [
        `Objek sampah terdeteksi: "${requestPayload.detectedObject}"`,
        `Kategori fungsi pilihan pengguna: "${requestPayload.category}"`,
        `Alat & bahan yang dimiliki di rumah (availableTools): ${JSON.stringify(requestPayload.availableTools)}`,
        `Catatan tambahan pengguna (customNotes): "${requestPayload.customNotes || "-"}"`,
        "Susun 3–4 rekomendasi karya yang 100% hanya memakai alat di atas (atau teknik selip/lipat tanpa lem jika tidak ada lem) dan kembalikan JSON terstruktur sesuai schema.",
      ].join("\n");

  for (const modelName of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseJsonSchema: RECOMMEND_UPCYCLE_SCHEMA,
          temperature: 0.25,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) continue;

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as {
        riva_summary?: unknown;
        recommendations?: unknown;
      };

      const recommendations = sanitizeRecommendations(
        parsed.recommendations,
        fallback
      );
      const riva_summary =
        typeof parsed.riva_summary === "string" && parsed.riva_summary.trim()
          ? stripRupiah(parsed.riva_summary)
          : fallback.riva_summary;

      const result: RecommendUpcycleResponse = {
        source: "gemini",
        model: modelName,
        riva_summary,
        recommendations,
      };

      return NextResponse.json(result);
    } catch (err) {
      console.warn(
        `[/api/recommend-upcycle] Model ${modelName} error:`,
        err instanceof Error ? err.message : "Unknown error"
      );
    }
  }

  return NextResponse.json(fallback);
}

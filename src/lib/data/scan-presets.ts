import { BANTUL_LOCATIONS } from "@/lib/data/bantul-locations";
import { aggregateResponseR3 } from "@/lib/data/r3-utils";
import type {
  BankSampahLocation,
  ScanAgentResponse,
  ScanDetectedItem,
  ScanPresetId,
  WasteStream,
} from "@/lib/types";

export interface ScanPresetSample {
  id: ScanPresetId;
  label: string;
  shortLabel: string;
  description: string;
  imageUrl: string;
}

function encodeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

// Crisp tabletop scenes aligned 1:1 with bounding box percentages [ymin, xmin, ymax, xmax]
const MIXED_CANTEEN_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E4E4E7"/>
      <stop offset="55%" stop-color="#F4F4F5"/>
      <stop offset="100%" stop-color="#E7E5E4"/>
    </linearGradient>
    <linearGradient id="pet" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#BAE6FD" stop-opacity="0.85"/>
      <stop offset="50%" stop-color="#F0F9FF" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#7DD3FC" stop-opacity="0.8"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="625" fill="url(#bg)"/>
  <ellipse cx="500" cy="495" rx="440" ry="70" fill="#D4D4D8" opacity="0.45"/>

  <!-- Item 1: Kulit Pisang / Organik (bbox: ymin=48, xmin=10, ymax=84, xmax=34 -> x:100..340, y:300..525) -->
  <g>
    <ellipse cx="220" cy="500" rx="95" ry="18" fill="#18181B" opacity="0.14"/>
    <path d="M 225 325 C 218 355, 222 390, 240 420 C 268 430, 305 452, 322 480 C 292 492, 250 470, 225 445 C 205 475, 175 505, 130 502 C 148 475, 178 446, 198 418 C 170 432, 135 452, 118 468 C 120 435, 155 402, 195 390 C 206 365, 210 338, 214 322 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="4" stroke-linejoin="round"/>
    <rect x="210" y="312" width="18" height="16" rx="4" fill="#713F12"/>
    <path d="M 218 415 C 235 435, 260 455, 285 466" fill="none" stroke="#854D0E" stroke-width="3" stroke-linecap="round"/>
  </g>

  <!-- Item 2: Botol PET Bening (bbox: ymin=20, xmin=36, ymax=76, xmax=54 -> x:360..540, y:125..475) -->
  <g>
    <ellipse cx="450" cy="465" rx="68" ry="14" fill="#18181B" opacity="0.14"/>
    <rect x="424" y="136" width="52" height="24" rx="5" fill="#F8FAFC" stroke="#94A3B8" stroke-width="3"/>
    <path d="M 426 160 L 474 160 L 496 218 L 496 440 C 496 456, 482 466, 466 466 L 434 466 C 418 466, 404 456, 404 440 L 404 218 Z" fill="url(#pet)" stroke="#38BDF8" stroke-width="4"/>
    <line x1="406" y1="265" x2="494" y2="265" stroke="#7DD3FC" stroke-width="3"/>
    <line x1="406" y1="305" x2="494" y2="305" stroke="#7DD3FC" stroke-width="3"/>
    <line x1="406" y1="345" x2="494" y2="345" stroke="#7DD3FC" stroke-width="3"/>
    <line x1="422" y1="210" x2="422" y2="430" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
  </g>

  <!-- Item 3: Kardus Berminyak (bbox: ymin=42, xmin=56, ymax=82, xmax=90 -> x:560..900, y:262..512) -->
  <g>
    <ellipse cx="730" cy="496" rx="145" ry="20" fill="#18181B" opacity="0.16"/>
    <polygon points="575,342 735,282 885,336 725,402" fill="#D6A97A" stroke="#92400E" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="575,342 725,402 725,492 575,432" fill="#B48352" stroke="#92400E" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="725,402 885,336 885,428 725,492" fill="#9A6B3E" stroke="#78350F" stroke-width="4" stroke-linejoin="round"/>
    <!-- Dark Oil Contamination Stains -->
    <ellipse cx="715" cy="340" rx="48" ry="20" fill="#78350F" opacity="0.52"/>
    <ellipse cx="790" cy="346" rx="28" ry="13" fill="#78350F" opacity="0.45"/>
    <circle cx="655" cy="415" r="22" fill="#78350F" opacity="0.48"/>
  </g>
</svg>
`);

const CLEAN_PET_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <rect width="1000" height="625" fill="#F4F4F5"/>
  <ellipse cx="500" cy="510" rx="380" ry="54" fill="#D4D4D8" opacity="0.5"/>
  <!-- Left Bottle (bbox: 20,20,80,46 -> x:200..460, y:125..500) -->
  <g>
    <rect x="302" y="142" width="56" height="26" rx="6" fill="#0284C7"/>
    <path d="M 304 168 L 356 168 L 392 232 L 392 465 C 392 482, 376 492, 358 492 L 302 492 C 284 492, 268 482, 268 465 L 268 232 Z" fill="#E0F2FE" stroke="#38BDF8" stroke-width="4.5"/>
    <line x1="292" y1="230" x2="292" y2="455" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
  </g>
  <!-- Right Bottle (bbox: 18,52,82,80 -> x:520..800, y:112..512) -->
  <g>
    <rect x="630" y="128" width="60" height="28" rx="6" fill="#15803D"/>
    <path d="M 632 156 L 688 156 L 732 225 L 732 478 C 732 496, 716 506, 696 506 L 624 506 C 604 506, 588 496, 588 478 L 588 225 Z" fill="#DCFCE7" stroke="#22C55E" stroke-width="4.5"/>
    <line x1="612" y1="224" x2="612" y2="468" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
  </g>
</svg>
`);

const OILY_CARDBOARD_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <rect width="1000" height="625" fill="#F4F4F5"/>
  <ellipse cx="500" cy="505" rx="400" ry="56" fill="#D4D4D8" opacity="0.5"/>
  <!-- Left Oily Box (bbox: 26,16,80,62 -> x:160..620, y:162..500) -->
  <g>
    <polygon points="180,260 390,178 600,256 390,342" fill="#D6A97A" stroke="#92400E" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="180,260 390,342 390,482 180,396" fill="#B48352" stroke="#92400E" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="390,342 600,256 600,398 390,482" fill="#9A6B3E" stroke="#78350F" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="385" cy="256" rx="82" ry="30" fill="#78350F" opacity="0.62"/>
    <ellipse cx="470" cy="285" rx="42" ry="18" fill="#78350F" opacity="0.52"/>
    <circle cx="290" cy="368" r="32" fill="#78350F" opacity="0.5"/>
  </g>
  <!-- Right Greasy Paper Wrap (bbox: 42,64,80,88 -> x:640..880, y:262..500) -->
  <g>
    <path d="M 656 320 L 845 280 L 866 456 L 672 486 Z" fill="#FDE68A" stroke="#B45309" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="755" cy="382" rx="52" ry="38" fill="#92400E" opacity="0.5"/>
    <circle cx="798" cy="432" r="24" fill="#92400E" opacity="0.45"/>
  </g>
</svg>
`);

const CLEAN_CARDBOARD_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <rect width="1000" height="625" fill="#F4F4F5"/>
  <ellipse cx="500" cy="510" rx="390" ry="52" fill="#D4D4D8" opacity="0.5"/>
  <g>
    <polygon points="260,230 500,145 740,226 500,315" fill="#E3BC8E" stroke="#92400E" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="260,230 500,315 500,485 260,398" fill="#C99A65" stroke="#92400E" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="500,315 740,226 740,398 500,485" fill="#B1804C" stroke="#78350F" stroke-width="5" stroke-linejoin="round"/>
    <line x1="380" y1="188" x2="620" y2="270" stroke="#78350F" stroke-width="3" stroke-dasharray="10 8" opacity="0.5"/>
  </g>
</svg>
`);

const SACHET_RESIDU_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <rect width="1000" height="625" fill="#F4F4F5"/>
  <ellipse cx="500" cy="515" rx="320" ry="48" fill="#D4D4D8" opacity="0.5"/>
  <g transform="rotate(-12 500 320)">
    <rect x="335" y="135" width="330" height="370" rx="18" fill="#F97316" stroke="#9A3412" stroke-width="6"/>
    <rect x="365" y="185" width="270" height="190" rx="12" fill="#FEF3C7" stroke="#D97706" stroke-width="4"/>
    <path d="M 335 155 L 665 155 M 335 485 L 665 485" stroke="#EA580C" stroke-width="6" stroke-dasharray="10 8"/>
    <circle cx="500" cy="280" r="46" fill="#EF4444" opacity="0.22"/>
    <path d="M 465 280 L 535 280 M 500 245 L 500 315" stroke="#B91C1C" stroke-width="7" stroke-linecap="round" opacity="0.7"/>
  </g>
</svg>
`);

export const SCAN_PRESETS: ScanPresetSample[] = [
  {
    id: "mixed_canteen",
    label: "Sampah Campuran Kantin",
    shortLabel: "Campuran Kantin",
    description: "Kulit pisang, botol PET bersih, dan kardus bernoda minyak.",
    imageUrl: MIXED_CANTEEN_SVG,
  },
  {
    id: "clean_pet",
    label: "Botol PET Bersih",
    shortLabel: "PET Bersih",
    description: "Dua botol plastik PET kering tanpa kontaminasi cairan.",
    imageUrl: CLEAN_PET_SVG,
  },
  {
    id: "clean_cardboard",
    label: "Kardus Bekas Kering",
    shortLabel: "Kardus Bersih",
    description: "Kardus paket kering bebas minyak — siap rakit Organizer / Stand 3D.",
    imageUrl: CLEAN_CARDBOARD_SVG,
  },
  {
    id: "sachet_residu",
    label: "Kemasan Sachet Multilayer",
    shortLabel: "Sachet Residu",
    description: "Kemasan multilayer foil/plastik komposit — diarahkan ke TPS3R.",
    imageUrl: SACHET_RESIDU_SVG,
  },
  {
    id: "oily_cardboard",
    label: "Kardus Berminyak",
    shortLabel: "Kardus Minyak",
    description: "Kemasan kardus dan kertas makan bernoda minyak membandel.",
    imageUrl: OILY_CARDBOARD_SVG,
  },
  {
    id: "organic_food",
    label: "Sisa Makanan & Daun Organik",
    shortLabel: "Organik",
    description: "Kulit buah & sayuran segar untuk Mitra Kompos / TPS3R Se-DIY.",
    imageUrl: encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625">
  <rect width="1000" height="625" fill="#F0FDF4"/>
  <ellipse cx="500" cy="505" rx="380" ry="54" fill="#BBF7D0" opacity="0.55"/>
  <g>
    <ellipse cx="330" cy="480" rx="135" ry="22" fill="#14532D" opacity="0.12"/>
    <path d="M 335 235 C 320 290, 326 355, 355 405 C 405 422, 468 455, 495 495 C 445 512, 378 475, 338 438 C 304 486, 254 522, 182 516 C 212 475, 260 432, 292 390 C 245 412, 192 442, 162 465 C 166 414, 224 360, 288 340 C 305 302, 312 260, 318 232 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="5" stroke-linejoin="round"/>
    <rect x="310" y="216" width="26" height="24" rx="5" fill="#713F12"/>
  </g>
  <g>
    <ellipse cx="690" cy="472" rx="130" ry="20" fill="#14532D" opacity="0.12"/>
    <path d="M 555 452 C 520 355, 585 245, 725 225 C 795 280, 825 385, 745 458 C 685 488, 605 485, 555 452 Z" fill="#22C55E" stroke="#15803D" stroke-width="5"/>
    <path d="M 575 452 C 625 385, 675 315, 722 232" fill="none" stroke="#DCFCE7" stroke-width="5" stroke-linecap="round"/>
    <path d="M 622 392 L 690 385 M 652 342 L 732 332" fill="none" stroke="#DCFCE7" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`),
  },
];

export function selectAvailableDropPoint(
  primaryStream: WasteStream,
  locations: BankSampahLocation[] = BANTUL_LOCATIONS
): BankSampahLocation {
  const activePool = locations.filter(
    (loc) =>
      loc.type !== "tpa_tertutup" &&
      loc.status !== "ditutup" &&
      loc.status !== "penuh" &&
      !loc.manualClosed &&
      loc.capacityPercent < 95
  );

  const preferredAvailable = activePool.filter((loc) => loc.capacityPercent < 75);
  const candidates =
    preferredAvailable.length > 0 ? preferredAvailable : activePool;

  const matchingStream = candidates.filter((loc) =>
    primaryStream === "organik"
      ? loc.acceptedStreams.includes("organik")
      : loc.acceptedStreams.includes("anorganik")
  );

  const pool = matchingStream.length > 0 ? matchingStream : candidates;
  const sorted = [...pool].sort(
    (a, b) => a.distanceKm - b.distanceKm || a.capacityPercent - b.capacityPercent
  );

  return (
    sorted[0] ??
    locations.find((loc) => loc.type !== "tpa_tertutup") ??
    BANTUL_LOCATIONS[0]!
  );
}

export function buildSimulatedScanResult(
  presetId: ScanPresetId,
  locations: BankSampahLocation[] = BANTUL_LOCATIONS
): ScanAgentResponse {
  if (presetId === "clean_pet") {
    const items: ScanDetectedItem[] = [
      {
        id: "pet-600",
        name: "Botol Plastik PET 600ml",
        category: "anorganik",
        condition: "lolos",
        reason: "Kondisi bersih, kering, dan bebas sisa minuman manis.",
        estimated_weight_gram: 35,
        points_earned: 30,
        bbox: [20, 20, 80, 46],
        isRecyclable: true,
        r3_categories: ["REUSE", "RECYCLE"],
        r3_advice:
          "Gunakan ulang botol bersih ini sebagai pot tanaman di Studio Daur 3D atau setor ke Bank Sampah DIY.",
      },
      {
        id: "pet-1500",
        name: "Botol PET 1,5L Bilas Kering",
        category: "anorganik",
        condition: "lolos",
        reason: "Material PET bernilai tinggi siap setor Bank Sampah atau Studio 3D.",
        estimated_weight_gram: 60,
        points_earned: 35,
        bbox: [18, 52, 82, 80],
        isRecyclable: true,
        r3_categories: ["REUSE", "RECYCLE"],
        r3_advice:
          "Manfaatkan kembali botol 1,5L sebagai pot hidroponik atau remukkan rapi untuk daur ulang Bank Sampah.",
      },
    ];
    const dropPoint = selectAvailableDropPoint("anorganik", locations);
    const rootR3 = aggregateResponseR3(items);

    return {
      source: "simulation",
      model: "gemini-3.5-flash-lite (simulasi)",
      summary:
        "Seluruh botol PET bersih lolos audit kualitas. Siap disetor atau diolah di Studio 3D.",
      overall_status: "warn",
      total_points: 65,
      total_diverted_gram: 95,
      ...rootR3,
      items,
      agent_steps: [
        {
          step: 1,
          title: "Deteksi Multi-Objek PET",
          detail: "2 botol PET teridentifikasi dengan integritas bentuk baik.",
          status: "done",
        },
        {
          step: 2,
          title: "Uji Kontaminasi Cairan",
          detail: "Tidak ditemukan sisa cairan atau noda minyak pada dinding botol.",
          status: "done",
        },
        {
          step: 3,
          title: "Pencocokan Bank Sampah DIY",
          detail: `Mengalokasikan rute ke ${dropPoint.name} (${dropPoint.capacityPercent}% terisi).`,
          status: "done",
        },
        {
          step: 4,
          title: "Rekomendasi Olah 3D",
          detail: "Botol utuh cocok untuk proyek Pot Hidroponik Botol PET di /kreasi.",
          status: "done",
        },
      ],
      recommended_actions: {
        route_to_drop_point: {
          locationId: dropPoint.id,
          locationName: dropPoint.name,
          district: dropPoint.district,
          capacityPercent: dropPoint.capacityPercent,
          distanceKm: dropPoint.distanceKm,
          reason: "Kapasitas longgar untuk menerima botol PET bersih.",
        },
        suggest_3d_upcycle: {
          title: "Pot Hidroponik Botol PET",
          wasteType: "Botol PET",
          savedKgEstimate: 1.2,
          reason: "Botol PET utuh mudah diubah menjadi pot self-watering kelas.",
        },
        kiosk_voice_instruction:
          "Dua botol plastik P E T bersih lolos audit. Masukkan ke tempat sampah kuning anorganik untuk meraih enam puluh lima poin hijau.",
      },
    };
  }

  if (presetId === "clean_cardboard") {
    const items: ScanDetectedItem[] = [
      {
        id: "kardus-kering-bersih",
        name: "Kardus Bekas Kering",
        category: "anorganik",
        condition: "lolos",
        reason: "Serat kardus utuh, kering, dan bebas noda minyak.",
        estimated_weight_gram: 180,
        points_earned: 35,
        bbox: [22, 24, 78, 76],
        isRecyclable: true,
        r3_categories: ["REUSE", "RECYCLE"],
        r3_advice:
          "Ubah kardus kering menjadi organizer meja di Studio 3D atau lipat pipih untuk disetor ke Bank Sampah.",
      },
    ];
    const dropPoint = selectAvailableDropPoint("anorganik", locations);
    const rootR3 = aggregateResponseR3(items);

    return {
      source: "simulation",
      model: "gemini-3.5-flash-lite (simulasi)",
      summary:
        "Kardus bekas kering lolos audit (+35 Poin Hijau). Cocok untuk Organizer Meja atau Stand HP di Studio Daur 3D.",
      overall_status: "warn",
      total_points: 35,
      total_diverted_gram: 180,
      ...rootR3,
      items,
      agent_steps: [
        {
          step: 1,
          title: "Deteksi Serat Kardus",
          detail: "1 box kardus bergelombang kering teridentifikasi.",
          status: "done",
        },
        {
          step: 2,
          title: "Uji Bebas Minyak & Lembap",
          detail: "Permukaan kering tanpa noda lemak atau kuah makanan.",
          status: "done",
        },
        {
          step: 3,
          title: "Pencocokan Bank Sampah DIY",
          detail: `Siap disetor ke ${dropPoint.name} (${dropPoint.capacityPercent}%) atau dirakit di Studio Daur 3D.`,
          status: "done",
        },
      ],
      recommended_actions: {
        route_to_drop_point: {
          locationId: dropPoint.id,
          locationName: dropPoint.name,
          district: dropPoint.district,
          capacityPercent: dropPoint.capacityPercent,
          distanceKm: dropPoint.distanceKm,
          reason: "Kapasitas longgar untuk kardus kering terlipat.",
        },
        suggest_3d_upcycle: {
          title: "Organizer Meja Kardus",
          wasteType: "Kardus",
          savedKgEstimate: 0.9,
          reason: "Kardus kering sangat kokoh untuk rak meja belajar atau stand HP.",
        },
        kiosk_voice_instruction:
          "Kardus bekas kering lolos audit. Lepas lakban plastik, lipat pipih, dan raih tiga puluh lima poin hijau.",
      },
    };
  }

  if (presetId === "sachet_residu") {
    const items: ScanDetectedItem[] = [
      {
        id: "kemasan-sachet-multilayer",
        name: "Kemasan Sachet Multilayer",
        category: "residu",
        condition: "terkontaminasi",
        reason: "Material komposit foil + plastik tidak dapat didaur ulang mandiri.",
        estimated_weight_gram: 10,
        points_earned: 10,
        bbox: [20, 32, 82, 68],
        isRecyclable: false,
        r3_categories: ["REDUCE"],
        r3_advice:
          "Kurangi kemasan sachet sekali pakai dengan produk isi ulang dan pisahkan residu ini untuk disetor ke TPS3R.",
      },
    ];
    const dropPoint = selectAvailableDropPoint("organik", locations);
    const rootR3 = aggregateResponseR3(items);

    return {
      source: "simulation",
      model: "gemini-3.5-flash-lite (simulasi)",
      summary:
        "Sampah ini termasuk residu multilayer. Yuk arahkan ke TPS3R terdekat agar tidak mencemari lingkungan!",
      overall_status: "alert",
      total_points: 10,
      total_diverted_gram: 10,
      ...rootR3,
      items,
      agent_steps: [
        {
          step: 1,
          title: "Deteksi Kemasan Multilayer",
          detail: "Kemasan sachet berlapis foil/plastik teridentifikasi.",
          status: "warn",
        },
        {
          step: 2,
          title: "Kunci Opsi Upcycling 3D",
          detail: "Tidak disarankan untuk DIY/upcycling 3D karena komposit sulit dilem & rentan residu.",
          status: "alert",
        },
        {
          step: 3,
          title: "Smart Routing Residu Se-DIY",
          detail: `Dialihkan aman ke ${dropPoint.name} (${dropPoint.capacityPercent}% terisi).`,
          status: "done",
        },
      ],
      recommended_actions: {
        route_to_drop_point: {
          locationId: dropPoint.id,
          locationName: dropPoint.name,
          district: dropPoint.district,
          capacityPercent: dropPoint.capacityPercent,
          distanceKm: dropPoint.distanceKm,
          reason: "TPS3R terdekat berstatus Tersedia untuk menampung residu terpilah.",
        },
        suggest_3d_upcycle: null,
        kiosk_voice_instruction:
          "Sampah ini termasuk residu multilayer. Yuk arahkan ke TPS3R terdekat agar tidak mencemari lingkungan.",
      },
    };
  }

  if (presetId === "oily_cardboard") {
    const items: ScanDetectedItem[] = [
      {
        id: "kardus-minyak",
        name: "Kardus Nasi Bernoda Minyak",
        category: "residu",
        condition: "terkontaminasi",
        reason: "Serat kardus terserap minyak goreng — tidak dapat didaur ulang.",
        estimated_weight_gram: 210,
        points_earned: 0,
        bbox: [26, 16, 80, 62],
        isRecyclable: false,
        r3_categories: ["REDUCE"],
        r3_advice:
          "Gunakan kotak makan guna ulang agar kemasan kertas tidak berminyak, lalu isolasi kardus kotor ini ke jalur residu TPS3R.",
      },
      {
        id: "kertas-kuah",
        name: "Kertas Pembungkus Berkuah",
        category: "residu",
        condition: "terkontaminasi",
        reason: "Terkontaminasi minyak dan kuah; wajib dipisah dari kertas kering.",
        estimated_weight_gram: 65,
        points_earned: 0,
        bbox: [42, 64, 80, 88],
        isRecyclable: false,
        r3_categories: ["REDUCE"],
        r3_advice:
          "Kurangi pembungkus makanan sekali pakai dengan membawa wadah pribadi agar bebas timbulan residu berminyak.",
      },
    ];
    const dropPoint = selectAvailableDropPoint("organik", locations);
    const rootR3 = aggregateResponseR3(items);

    return {
      source: "simulation",
      model: "gemini-3.5-flash-lite (simulasi)",
      summary:
        "Kontaminasi minyak terdeteksi pada seluruh kemasan. Residu bernilai 0 Poin dan harus diisolasi.",
      overall_status: "alert",
      total_points: 0,
      total_diverted_gram: 0,
      ...rootR3,
      items,
      agent_steps: [
        {
          step: 1,
          title: "Deteksi Kemasan Kertas/Kardus",
          detail: "2 objek berbahan serat terdeteksi pada bingkai kamera.",
          status: "done",
        },
        {
          step: 2,
          title: "Audit Noda Minyak (Ditolak Daur Ulang)",
          detail: "Terdeteksi noda lemak jenuh; mencampurnya akan merusak 1 karung kardus bersih.",
          status: "alert",
        },
        {
          step: 3,
          title: "Isolasi Residu (0 Poin Hijau)",
          detail: "Sesuai aturan kualitas, item terkontaminasi mendapat 0 Poin dan masuk tong merah.",
          status: "alert",
        },
      ],
      recommended_actions: {
        route_to_drop_point: {
          locationId: dropPoint.id,
          locationName: dropPoint.name,
          district: dropPoint.district,
          capacityPercent: dropPoint.capacityPercent,
          distanceKm: dropPoint.distanceKm,
          reason: "Gunakan titik ini hanya bila menyetor organik/anorganik bersih terpisah.",
        },
        suggest_3d_upcycle: null,
        kiosk_voice_instruction:
          "Perhatian. Kardus dan kertas bernoda minyak terdeteksi sebagai residu. Masukkan ke tempat sampah merah agar tidak mencemari sampah daur ulang lainnya.",
      },
    };
  }

  if (presetId === "organic_food") {
    const items: ScanDetectedItem[] = [
      {
        id: "kulit-pisang-organik",
        name: "Sisa Makanan & Kulit Buah",
        category: "organik",
        condition: "lolos",
        reason: "Organik basah murni — cepat terurai untuk kompos / budidaya maggot BSF.",
        estimated_weight_gram: 260,
        points_earned: 20,
        bbox: [30, 16, 82, 50],
        isRecyclable: true,
        r3_categories: ["RECYCLE"],
        r3_advice:
          "Salurkan sisa makanan dan kulit buah ini ke Mitra Kompos atau TPS3R agar terurai menjadi pupuk organik.",
      },
      {
        id: "daun-sayur-organik",
        name: "Daun & Potongan Sayur Segar",
        category: "organik",
        condition: "lolos",
        reason: "Bebas plastik & karet — layak disalurkan langsung ke Mitra Kompos Sewon.",
        estimated_weight_gram: 180,
        points_earned: 15,
        bbox: [28, 52, 78, 82],
        isRecyclable: true,
        r3_categories: ["RECYCLE"],
        r3_advice:
          "Daur ulang daun dan potongan sayur ke komposter atau budidaya maggot BSF di TPS3R tanpa tercampur plastik.",
      },
    ];
    const dropPoint = selectAvailableDropPoint("organik", locations);
    const rootR3 = aggregateResponseR3(items);

    return {
      source: "simulation",
      model: "gemini-3.5-flash-lite (simulasi)",
      summary:
        "Sampah organik bersih terdeteksi (+35 Poin Hijau). Tidak cocok untuk kerajinan DIY — salurkan ke Mitra Kompos & Maggot Sewon.",
      overall_status: "scan",
      total_points: 35,
      total_diverted_gram: 440,
      ...rootR3,
      items,
      agent_steps: [
        {
          step: 1,
          title: "Deteksi Aliran Organik Murni",
          detail: "2 item organik teridentifikasi bebas plastik/logam.",
          status: "done",
        },
        {
          step: 2,
          title: "Evaluasi Kelayakan Kerajinan",
          detail: "Organik mudah membusuk; dialihkan dari Studio 3D ke Mitra Kompos.",
          status: "warn",
        },
        {
          step: 3,
          title: "Rute Mitra Kompos & Maggot DIY",
          detail: `Menyarankan ${dropPoint.name} (${dropPoint.capacityPercent}% terisi).`,
          status: "done",
        },
      ],
      recommended_actions: {
        route_to_drop_point: {
          locationId: dropPoint.id,
          locationName: dropPoint.name,
          district: dropPoint.district,
          capacityPercent: dropPoint.capacityPercent,
          distanceKm: dropPoint.distanceKm,
          reason: "Unit olah kompos & maggot dengan kapasitas longgar.",
        },
        suggest_3d_upcycle: null,
        kiosk_voice_instruction:
          "Sampah organik terdeteksi. Masukkan ke tempat sampah hijau organik untuk dikomposkan dan raih tiga puluh lima poin hijau.",
      },
    };
  }

  // Default: mixed_canteen
  const items: ScanDetectedItem[] = [
    {
      id: "kulit-pisang",
      name: "Kulit Pisang / Sisa Organik",
      category: "organik",
      condition: "lolos",
      reason: "Organik murni bebas plastik — layak olah kompos / maggot.",
      estimated_weight_gram: 120,
      points_earned: 20,
      bbox: [48, 10, 84, 34],
      isRecyclable: true,
      r3_categories: ["RECYCLE"],
      r3_advice:
        "Olah kulit pisang ke komposter atau salurkan ke Mitra Kompos & Maggot TPS3R terdekat.",
    },
    {
      id: "botol-pet-bening",
      name: "Botol Plastik PET Bening",
      category: "anorganik",
      condition: "lolos",
      reason: "Botol kering dan bening — bernilai tinggi untuk Bank Sampah.",
      estimated_weight_gram: 45,
      points_earned: 30,
      bbox: [20, 36, 76, 54],
      isRecyclable: true,
      r3_categories: ["REUSE", "RECYCLE"],
      r3_advice:
        "Manfaatkan ulang botol PET bersih di Studio Daur 3D atau setor ke Bank Sampah DIY.",
    },
    {
      id: "kardus-berminyak",
      name: "Kardus Bernoda Minyak",
      category: "residu",
      condition: "terkontaminasi",
      reason: "Terdapat noda minyak; diblokir dari daur ulang kardus bersih (0 Poin).",
      estimated_weight_gram: 180,
      points_earned: 0,
      bbox: [42, 56, 82, 90],
      isRecyclable: false,
      r3_categories: ["REDUCE"],
      r3_advice:
        "Kurangi pembungkus makanan sekali pakai dan pisahkan kardus berminyak ini ke tong residu.",
    },
  ];
  const dropPoint = selectAvailableDropPoint("anorganik", locations);
  const rootR3 = aggregateResponseR3(items);

  return {
    source: "simulation",
    model: "gemini-3.5-flash-lite (simulasi)",
    summary:
      "2 item lolos pilah (+50 Poin Hijau) & 1 item terkontaminasi minyak dipisahkan ke Residu (0 Poin).",
    overall_status: "scan",
    total_points: 50,
    total_diverted_gram: 165,
    ...rootR3,
    items,
    agent_steps: [
      {
        step: 1,
        title: "Multi-Object Vision Audit",
        detail: "3 benda berbeda terdeteksi: kulit pisang, botol PET, dan kardus makan.",
        status: "done",
      },
      {
        step: 2,
        title: "Deteksi Noda & Kontaminasi",
        detail: "Kardus bernoda minyak ditandai Residu (0 Poin) agar tidak mencemari PET bersih.",
        status: "alert",
      },
      {
        step: 3,
        title: "Pencocokan Rute Pengalihan DIY",
        detail: `Setor PET & organik ke ${dropPoint.name} (kapasitas ${dropPoint.capacityPercent}%, bukan ke TPA Piyungan).`,
        status: "done",
      },
      {
        step: 4,
        title: "Saran Rakitan Studio 3D",
        detail: "Botol PET dapat dikreasikan menjadi Pot Hidroponik Botol PET.",
        status: "done",
      },
    ],
    recommended_actions: {
      route_to_drop_point: {
        locationId: dropPoint.id,
        locationName: dropPoint.name,
        district: dropPoint.district,
        capacityPercent: dropPoint.capacityPercent,
        distanceKm: dropPoint.distanceKm,
        reason: "Kapasitas harian masih aman di bawah ambang 85%.",
      },
      suggest_3d_upcycle: {
        title: "Pot Hidroponik Botol PET",
        wasteType: "Botol PET",
        savedKgEstimate: 1.2,
        reason: "Botol PET bersih bisa langsung dipakai untuk proyek hidroponik sekolah.",
      },
      kiosk_voice_instruction:
        "Audit selesai. Masukkan kulit pisang ke wadah hijau organik, botol plastik ke wadah kuning, dan pisahkan kardus berminyak ke wadah merah residu. Anda meraih lima puluh poin hijau.",
    },
  };
}

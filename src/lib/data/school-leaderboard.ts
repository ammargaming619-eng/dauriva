import type { SchoolLeaderboardEntry } from "@/lib/types";

export interface ImpactSummaryMetrics {
  aiAccuracyPercent: number;
  totalDivertedKg: number;
  activePointsCount: number;
  participatingSchoolsCount: number;
}

export const BANTUL_IMPACT_SUMMARY: ImpactSummaryMetrics = {
  aiAccuracyPercent: 94,
  totalDivertedKg: 4090,
  activePointsCount: 6,
  participatingSchoolsCount: 14,
};

export const SCHOOL_LEADERBOARD: SchoolLeaderboardEntry[] = [
  {
    rank: 1,
    id: "sman-1-bantul",
    schoolName: "SMAN 1 Bantul",
    district: "Bantul",
    adiwiyataLevel: "Mandiri",
    greenPoints: 12480,
    streakDays: 28,
    divertedFromTpaKg: 985,
    sortingAccuracyPercent: 96,
    raporGrade: "A+",
  },
  {
    rank: 2,
    id: "smpn-1-sewon",
    schoolName: "SMPN 1 Sewon",
    district: "Sewon",
    adiwiyataLevel: "Nasional",
    greenPoints: 11340,
    streakDays: 24,
    divertedFromTpaKg: 870,
    sortingAccuracyPercent: 94,
    raporGrade: "A+",
  },
  {
    rank: 3,
    id: "smkn-1-bantul",
    schoolName: "SMKN 1 Bantul",
    district: "Bantul",
    adiwiyataLevel: "Nasional",
    greenPoints: 10190,
    streakDays: 19,
    divertedFromTpaKg: 760,
    sortingAccuracyPercent: 92,
    raporGrade: "A",
  },
  {
    rank: 4,
    id: "sman-1-kasihan",
    schoolName: "SMAN 1 Kasihan",
    district: "Kasihan",
    adiwiyataLevel: "Provinsi",
    greenPoints: 9420,
    streakDays: 17,
    divertedFromTpaKg: 645,
    sortingAccuracyPercent: 91,
    raporGrade: "A",
  },
  {
    rank: 5,
    id: "smpn-1-jetis",
    schoolName: "SMPN 1 Jetis",
    district: "Jetis",
    adiwiyataLevel: "Provinsi",
    greenPoints: 8650,
    streakDays: 14,
    divertedFromTpaKg: 480,
    sortingAccuracyPercent: 89,
    raporGrade: "B+",
  },
  {
    rank: 6,
    id: "sman-1-banguntapan",
    schoolName: "SMAN 1 Banguntapan",
    district: "Banguntapan",
    adiwiyataLevel: "Kabupaten",
    greenPoints: 7910,
    streakDays: 11,
    divertedFromTpaKg: 350,
    sortingAccuracyPercent: 87,
    raporGrade: "B+",
  },
];

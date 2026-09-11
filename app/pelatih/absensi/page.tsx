"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  Search,
  CalendarDays,
  Users,
  CheckCircle2,
  AlertTriangle,
  FileText,
  XCircle,
  Save,
  ChevronDown,
  X,
  ShieldCheck,
  Check,
  Sparkles,
  Layers,
  Trophy,
  Flame,
  Clock,
  UserCheck
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  useCoachSessionAttendance,
  useCoachSessionDetail,
  useCoachSessions,
  useUpdateCoachSessionAttendance,
} from "@/lib/api/coach/use-coach";

// Definisi Status Absensi
type AttendanceStatus = "Hadir" | "Sakit" | "Izin" | "Alpa" | null;

interface Student {
  id: string;
  name: string;
  nisn: string;
  position?: string;
  jerseyNumber?: number;
}

function mapAttendanceStatus(value: unknown): AttendanceStatus {
  const status = String(value ?? "").toLowerCase().replace(/[-\s]/g, "_");
  if (["hadir", "present", "attendance", "attended"].includes(status)) return "Hadir";
  if (["sakit", "sick", "ill"].includes(status)) return "Sakit";
  if (["izin", "permit", "excused"].includes(status)) return "Izin";
  if (["alpa", "alpha", "absent", "tidak_hadir", "not_present"].includes(status)) return "Alpa";
  return null;
}

function toApiAttendanceStatus(status: AttendanceStatus): string | null {
  if (status === "Hadir") return "present";
  if (status === "Sakit") return "sick";
  if (status === "Izin") return "permit";
  if (status === "Alpa") return "absent";
  return null;
}

function getAttendanceRows(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const data = payload as Record<string, unknown>;
  for (const key of ["data", "attendance", "records", "items", "students"]) {
    const value = data[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      const nested = getAttendanceRows(value);
      if (nested.length > 0) return nested;
    }
  }

  return Object.entries(data).map(([studentId, value]) => ({
    student_id: studentId,
    status: value,
  }));
}

function getAttendanceRecordMap(payload: unknown): Record<string, AttendanceStatus> {
  return getAttendanceRows(payload).reduce<Record<string, AttendanceStatus>>((result, row) => {
    if (!row || typeof row !== "object") return result;
    const item = row as Record<string, unknown>;
    const studentId = item.student_id ?? item.studentId ?? (item.student as Record<string, unknown> | undefined)?.id;
    const status = mapAttendanceStatus(
      item.status ?? item.attendance_status ?? item.attendance ?? item.presence,
    );
    if (studentId && status) result[String(studentId)] = status;
    return result;
  }, {});
}

function getApiStudents(payload: unknown): Student[] {
  const students = new Map<string, Student>();

  for (const row of getAttendanceRows(payload)) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    const nestedStudent = [item.student, item.player, item.user].find(
      (value) => value && typeof value === "object",
    ) as Record<string, unknown> | undefined;
    const id = item.student_id ?? item.studentId ?? nestedStudent?.id ?? item.id;
    const name = item.student_name ?? item.studentName ?? nestedStudent?.name ?? nestedStudent?.full_name;
    if (!id || !name) continue;

    students.set(String(id), {
      id: String(id),
      name: String(name),
      nisn: String(item.nisn ?? nestedStudent?.nisn ?? nestedStudent?.student_number ?? "-"),
      position: item.position ? String(item.position) : nestedStudent?.position ? String(nestedStudent.position) : undefined,
      jerseyNumber: item.jersey_number
        ? Number(item.jersey_number)
        : nestedStudent?.jersey_number
          ? Number(nestedStudent.jersey_number)
          : undefined,
    });
  }

  return Array.from(students.values());
}

function getApiSessionMeta(payloads: unknown[]): {
  date: string | null;
  ku: string;
  teamName: string;
  name: string;
} {
  const objects = payloads.flatMap((payload) => {
    if (!payload || typeof payload !== "object") return [];
    const root = payload as Record<string, unknown>;
    const data = root.data && typeof root.data === "object" ? root.data as Record<string, unknown> : null;
    const session = root.session && typeof root.session === "object" ? root.session as Record<string, unknown> : null;
    const nestedSession = data?.session && typeof data.session === "object" ? data.session as Record<string, unknown> : null;
    return [root, data, session, nestedSession].filter(Boolean) as Record<string, unknown>[];
  });

  const session = objects.find((item) =>
    ["session_date", "date", "start_at", "squad", "team", "class", "age_class"].some((key) => key in item),
  );
  const squad = [session?.squad, session?.team, session?.class, session?.age_class].find(
    (value) => value && typeof value === "object",
  ) as Record<string, unknown> | undefined;
  const dateValue = session?.session_date ?? session?.date ?? session?.training_date ?? session?.start_at;
  const ku = session?.age_class_name ?? session?.class_name ?? session?.age_class ?? squad?.name ?? "-";
  const teamName = session?.team_name ?? session?.squad_name ?? squad?.team_name ?? squad?.team ?? "-";
  const name = session?.title ?? session?.name ?? squad?.name ?? "-";

  return {
    date: dateValue ? String(dateValue) : null,
    ku: typeof ku === "object" ? String((ku as Record<string, unknown>).name ?? "-") : String(ku),
    teamName: typeof teamName === "object" ? String((teamName as Record<string, unknown>).name ?? "-") : String(teamName),
    name: typeof name === "object" ? String((name as Record<string, unknown>).name ?? "-") : String(name),
  };
}

export interface SquadItem {
  id: string;
  ku: string; 
  age_class_id?: string | number;
  ageClassId?: string | number;
  teamName: string; 
  shortName: string;
  name: string;
  ageCategory: string;
  schedule: string;
  field: string;
  headCoach: string;
  isDefaultCoachSquad?: boolean;
  students: Student[];
}

// SEMUA KELOMPOK USIA DAN TIM SSB BINNA BANUA
// Tim terbagi menjadi: Tim Utama, Training, dan Goal Keeper
export const ALL_SSB_SQUADS: SquadItem[] = [
  // ================= U 12 =================
  {
    id: "u12-utama",
    ku: "U 12",
    teamName: "Tim Utama",
    shortName: "U 12 Tim Utama",
    name: "U 12 Skuad Tim Utama",
    ageCategory: "Usia 11 - 12 Tahun (Tactical & Squad)",
    schedule: "Senin, Rabu & Jumat • 07:00 WITA",
    field: "Lapangan Utama Binna Banua",
    headCoach: "Coach Shin Tae-yong",
    isDefaultCoachSquad: true,
    students: [
      { id: "std-1", name: "Andi Pratama", nisn: "002401001", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-2", name: "Bima Arya", nisn: "002401002", position: "Gelandang", jerseyNumber: 8 },
      { id: "std-3", name: "Candra Wijaya", nisn: "002401003", position: "Sayap Kanan", jerseyNumber: 7 },
      { id: "std-4", name: "Deni Sumargo", nisn: "002401004", position: "Bek Tengah", jerseyNumber: 4 },
      { id: "std-5", name: "Evan Dimas", nisn: "002401005", position: "Gelandang Serang", jerseyNumber: 10 },
      { id: "std-6", name: "Gunawan Dwi", nisn: "002401007", position: "Bek Kiri", jerseyNumber: 3 },
      { id: "std-7", name: "Ilham Udin", nisn: "002401008", position: "Sayap Kiri", jerseyNumber: 11 },
    ],
  },
  {
    id: "u12-training",
    ku: "U 12",
    teamName: "Training",
    shortName: "U 12 Training",
    name: "U 12 Skuad Training",
    ageCategory: "Usia 11 - 12 Tahun (Pengembangan & Taktik)",
    schedule: "Selasa, Kamis & Sabtu • 16:00 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Choi Ju-young",
    students: [
      { id: "std-12t-1", name: "Hansamu Yama", nisn: "002412011", position: "Bek Tengah", jerseyNumber: 23 },
      { id: "std-12t-2", name: "Putu Gede", nisn: "002412012", position: "Bek Kanan", jerseyNumber: 2 },
      { id: "std-12t-3", name: "Zulfiandi", nisn: "002412013", position: "Gelandang Bertahan", jerseyNumber: 6 },
      { id: "std-12t-4", name: "Maldini Pali", nisn: "002412014", position: "Sayap Kanan", jerseyNumber: 15 },
      { id: "std-12t-5", name: "Paulo Sitanggang", nisn: "002412015", position: "Gelandang", jerseyNumber: 17 },
      { id: "std-12t-6", name: "Muchlis Hadi", nisn: "002412016", position: "Penyerang", jerseyNumber: 19 },
    ],
  },
  {
    id: "u12-gk",
    ku: "U 12",
    teamName: "Goal Keeper",
    shortName: "U 12 Goal Keeper",
    name: "U 12 Skuad Goal Keeper",
    ageCategory: "Usia 11 - 12 Tahun (Pelatihan Khusus Kiper)",
    schedule: "Senin s/d Jumat • 06:30 WITA",
    field: "Area Gawang Utama",
    headCoach: "Kim Bong-soo",
    students: [
      { id: "std-12gk-1", name: "Feri Sandria", nisn: "002401006", position: "Kiper Utama", jerseyNumber: 1 },
      { id: "std-12gk-2", name: "Ravi Murdianto", nisn: "002412022", position: "Kiper Kedua", jerseyNumber: 12 },
      { id: "std-12gk-3", name: "Awan Setho", nisn: "002412023", position: "Kiper Ketiga", jerseyNumber: 20 },
      { id: "std-12gk-4", name: "Nadeo Argawinata Jr", nisn: "002412024", position: "Kiper", jerseyNumber: 30 },
    ],
  },

  // ================= U 10 =================
  {
    id: "u10-utama",
    ku: "U 10",
    teamName: "Tim Utama",
    shortName: "U 10 Tim Utama",
    name: "U 10 Skuad Tim Utama",
    ageCategory: "Usia 8 - 10 Tahun (Skill & Technique)",
    schedule: "Selasa & Jumat • 15:30 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Indra Sjafri",
    students: [
      { id: "std-10-1", name: "Bagas Kaffa", nisn: "002410001", position: "Bek Kanan", jerseyNumber: 2 },
      { id: "std-10-2", name: "Bagus Kahfi", nisn: "002410002", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-10-3", name: "Rayhan Utina", nisn: "002410003", position: "Gelandang", jerseyNumber: 10 },
      { id: "std-10-4", name: "Dimas Drajad Jr", nisn: "002410004", position: "Penyerang", jerseyNumber: 11 },
      { id: "std-10-5", name: "Iqbal Gwijangge", nisn: "002410005", position: "Bek Tengah", jerseyNumber: 4 },
      { id: "std-10-6", name: "Rendy Juliansyah", nisn: "002410007", position: "Sayap Kiri", jerseyNumber: 7 },
    ],
  },
  {
    id: "u10-training",
    ku: "U 10",
    teamName: "Training",
    shortName: "U 10 Training",
    name: "U 10 Skuad Training",
    ageCategory: "Usia 8 - 10 Tahun (Skill & Technique)",
    schedule: "Rabu & Sabtu • 15:30 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Nova Arianto",
    students: [
      { id: "std-10t-1", name: "Haikal Ali", nisn: "002410011", position: "Gelandang", jerseyNumber: 8 },
      { id: "std-10t-2", name: "Tegar Infantrie", nisn: "002410012", position: "Gelandang Bertahan", jerseyNumber: 6 },
      { id: "std-10t-3", name: "Arya Gerry", nisn: "002410013", position: "Bek Kiri", jerseyNumber: 3 },
      { id: "std-10t-4", name: "David Maulana", nisn: "002410014", position: "Gelandang", jerseyNumber: 14 },
      { id: "std-10t-5", name: "Andre Oktaviansyah", nisn: "002410016", position: "Gelandang", jerseyNumber: 18 },
    ],
  },
  {
    id: "u10-gk",
    ku: "U 10",
    teamName: "Goal Keeper",
    shortName: "U 10 Goal Keeper",
    name: "U 10 Skuad Goal Keeper",
    ageCategory: "Usia 8 - 10 Tahun (Kiper Muda)",
    schedule: "Selasa & Jumat • 15:00 WITA",
    field: "Area Gawang Lapangan 2",
    headCoach: "Markus Horison",
    students: [
      { id: "std-10gk-1", name: "Fauzi Syahputra", nisn: "002410006", position: "Kiper", jerseyNumber: 1 },
      { id: "std-10gk-2", name: "Satria Tama Jr", nisn: "002410015", position: "Kiper", jerseyNumber: 20 },
      { id: "std-10gk-3", name: "Ernando Cilik", nisn: "002410017", position: "Kiper", jerseyNumber: 12 },
    ],
  },

  // ================= U 7 =================
  {
    id: "u7-utama",
    ku: "U 7",
    teamName: "Tim Utama",
    shortName: "U 7 Tim Utama",
    name: "U 7 Skuad Tim Utama",
    ageCategory: "Usia 6 - 7 Tahun (Fase Foundation)",
    schedule: "Senin & Rabu • 08:00 WITA",
    field: "Lapangan Rumput Mini A",
    headCoach: "Bima Sakti",
    students: [
      { id: "std-7-1", name: "Rafif Pratama", nisn: "002407001", position: "Penyerang", jerseyNumber: 10 },
      { id: "std-7-2", name: "Kenzo Alvaro", nisn: "002407002", position: "Gelandang", jerseyNumber: 7 },
      { id: "std-7-3", name: "Arka Mahendra", nisn: "002407003", position: "Gelandang", jerseyNumber: 8 },
      { id: "std-7-4", name: "Alif Nugroho", nisn: "002407004", position: "Bek", jerseyNumber: 4 },
      { id: "std-7-5", name: "Raditya Putra", nisn: "002407005", position: "Bek", jerseyNumber: 5 },
    ],
  },
  {
    id: "u7-training",
    ku: "U 7",
    teamName: "Training",
    shortName: "U 7 Training",
    name: "U 7 Skuad Training",
    ageCategory: "Usia 6 - 7 Tahun (Fase Foundation)",
    schedule: "Selasa & Kamis • 15:30 WITA",
    field: "Lapangan Rumput Mini B",
    headCoach: "Bima Sakti",
    students: [
      { id: "std-7b-1", name: "Gibran Rakasakti", nisn: "002407011", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-7b-2", name: "Rayyan Malik", nisn: "002407012", position: "Sayap Kanan", jerseyNumber: 11 },
      { id: "std-7b-3", name: "Azka Fauzan", nisn: "002407013", position: "Gelandang", jerseyNumber: 6 },
      { id: "std-7b-4", name: "Dafi Ahmad", nisn: "002407014", position: "Bek", jerseyNumber: 3 },
    ],
  },
  {
    id: "u7-gk",
    ku: "U 7",
    teamName: "Goal Keeper",
    shortName: "U 7 Goal Keeper",
    name: "U 7 Skuad Goal Keeper",
    ageCategory: "Usia 6 - 7 Tahun (Fondasi Kiper)",
    schedule: "Senin & Rabu • 07:30 WITA",
    field: "Area Gawang Mini",
    headCoach: "Kurnia Meiga",
    students: [
      { id: "std-7gk-1", name: "Danendra Akbar", nisn: "002407006", position: "Kiper", jerseyNumber: 1 },
      { id: "std-7gk-2", name: "Fathan Bilal", nisn: "002407015", position: "Kiper", jerseyNumber: 12 },
    ],
  },

  // ================= U 13 =================
  {
    id: "u13-utama",
    ku: "U 13",
    teamName: "Tim Utama",
    shortName: "U 13 Tim Utama",
    name: "U 13 Skuad Tim Utama",
    ageCategory: "Usia 12 - 13 Tahun (Tactical Squad)",
    schedule: "Senin & Kamis • 15:30 WITA",
    field: "Lapangan Utama Binna Banua",
    headCoach: "Coach Shin Tae-yong",
    students: [
      { id: "std-13-1", name: "Marcelino Ferdinan", nisn: "002413001", position: "Gelandang Serang", jerseyNumber: 10 },
      { id: "std-13-2", name: "Ronaldo Kwateh", nisn: "002413002", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-13-3", name: "Arkhan Fikri", nisn: "002413003", position: "Gelandang", jerseyNumber: 8 },
      { id: "std-13-4", name: "Kafiatur Rizky", nisn: "002413004", position: "Sayap Kiri", jerseyNumber: 11 },
      { id: "std-13-5", name: "Sulthan Zaky", nisn: "002413005", position: "Bek Tengah", jerseyNumber: 4 },
    ],
  },
  {
    id: "u13-training",
    ku: "U 13",
    teamName: "Training",
    shortName: "U 13 Training",
    name: "U 13 Skuad Training",
    ageCategory: "Usia 12 - 13 Tahun (Tactical Squad)",
    schedule: "Selasa & Jumat • 15:30 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Nova Arianto",
    students: [
      { id: "std-13t-1", name: "Figo Dennis", nisn: "002413006", position: "Gelandang Bertahan", jerseyNumber: 6 },
      { id: "std-13t-2", name: "Achmad Maulana", nisn: "002413012", position: "Gelandang", jerseyNumber: 14 },
      { id: "std-13t-3", name: "Frengky Missa", nisn: "002413013", position: "Bek Kiri", jerseyNumber: 17 },
      { id: "std-13t-4", name: "Dony Tri Pamungkas", nisn: "002413014", position: "Sayap Kiri", jerseyNumber: 15 },
    ],
  },
  {
    id: "u13-gk",
    ku: "U 13",
    teamName: "Goal Keeper",
    shortName: "U 13 Goal Keeper",
    name: "U 13 Skuad Goal Keeper",
    ageCategory: "Usia 12 - 13 Tahun (Spesialis Kiper)",
    schedule: "Senin & Kamis • 15:00 WITA",
    field: "Area Gawang Utama",
    headCoach: "Kim Bong-soo",
    students: [
      { id: "std-13gk-1", name: "Ikram Al Giffari", nisn: "002413021", position: "Kiper", jerseyNumber: 1 },
      { id: "std-13gk-2", name: "Andrika Fathir", nisn: "002413022", position: "Kiper", jerseyNumber: 12 },
    ],
  },

  // ================= U 15 =================
  {
    id: "u15-utama",
    ku: "U 15",
    teamName: "Tim Utama",
    shortName: "U 15 Tim Utama",
    name: "U 15 Skuad Tim Utama",
    ageCategory: "Usia 14 - 15 Tahun (Competitive Squad)",
    schedule: "Selasa, Kamis & Sabtu • 07:00 WITA",
    field: "Lapangan Utama Binna Banua",
    headCoach: "Budi Santosa",
    students: [
      { id: "std-15-1", name: "Andik Vermansyah", nisn: "002415001", position: "Sayap Kanan", jerseyNumber: 7 },
      { id: "std-15-2", name: "Kurniawan D.Y.", nisn: "002415002", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-15-3", name: "Ponaryo Astaman", nisn: "002415003", position: "Gelandang", jerseyNumber: 11 },
      { id: "std-15-4", name: "Charis Yulianto", nisn: "002415004", position: "Bek Tengah", jerseyNumber: 4 },
      { id: "std-15-5", name: "Savion Predovic", nisn: "002415006", position: "Gelandang", jerseyNumber: 17 },
    ],
  },
  {
    id: "u15-training",
    ku: "U 15",
    teamName: "Training",
    shortName: "U 15 Training",
    name: "U 15 Skuad Training",
    ageCategory: "Usia 14 - 15 Tahun (Competitive Squad)",
    schedule: "Rabu & Jumat • 16:00 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Indra Sjafri",
    students: [
      { id: "std-15t-1", name: "Syamsir Alam", nisn: "002415011", position: "Penyerang", jerseyNumber: 10 },
      { id: "std-15t-2", name: "Alfin Tuasalamony", nisn: "002415012", position: "Bek Kanan", jerseyNumber: 2 },
      { id: "std-15t-3", name: "Yericho Christiantoko", nisn: "002415013", position: "Bek Kiri", jerseyNumber: 3 },
      { id: "std-15t-4", name: "Yandi Sofyan", nisn: "002415014", position: "Penyerang", jerseyNumber: 18 },
    ],
  },
  {
    id: "u15-gk",
    ku: "U 15",
    teamName: "Goal Keeper",
    shortName: "U 15 Goal Keeper",
    name: "U 15 Skuad Goal Keeper",
    ageCategory: "Usia 14 - 15 Tahun (Spesialis Kiper)",
    schedule: "Selasa, Kamis & Sabtu • 06:30 WITA",
    field: "Area Gawang Utama",
    headCoach: "Kurnia Meiga",
    students: [
      { id: "std-15gk-1", name: "Kurnia Meiga Jr", nisn: "002415005", position: "Kiper Utama", jerseyNumber: 1 },
      { id: "std-15gk-2", name: "Daffa Fasya", nisn: "002415022", position: "Kiper", jerseyNumber: 12 },
    ],
  },

  // ================= U 17 =================
  {
    id: "u17-utama",
    ku: "U 17",
    teamName: "Tim Utama",
    shortName: "U 17 Tim Utama",
    name: "U 17 Skuad Tim Utama",
    ageCategory: "Usia 16 - 17 Tahun (Elite Academy)",
    schedule: "Rabu, Jumat & Minggu • 16:00 WITA",
    field: "Lapangan Utama Binna Banua",
    headCoach: "Budi Santosa",
    students: [
      { id: "std-17-1", name: "Egy Maulana Vikri", nisn: "002417001", position: "Sayap Kanan", jerseyNumber: 10 },
      { id: "std-17-2", name: "Witan Sulaeman", nisn: "002417002", position: "Sayap Kiri", jerseyNumber: 8 },
      { id: "std-17-3", name: "Asnawi Mangkualam", nisn: "002417003", position: "Bek Kanan", jerseyNumber: 14 },
      { id: "std-17-4", name: "Pratama Arhan", nisn: "002417004", position: "Bek Kiri", jerseyNumber: 12 },
      { id: "std-17-5", name: "Rizky Ridho", nisn: "002417005", position: "Bek Tengah", jerseyNumber: 5 },
    ],
  },
  {
    id: "u17-training",
    ku: "U 17",
    teamName: "Training",
    shortName: "U 17 Training",
    name: "U 17 Skuad Training",
    ageCategory: "Usia 16 - 17 Tahun (Elite Academy)",
    schedule: "Selasa & Kamis • 16:00 WITA",
    field: "Lapangan 2 SSB Binna Banua",
    headCoach: "Nova Arianto",
    students: [
      { id: "std-17t-1", name: "Hokky Caraka", nisn: "002417011", position: "Penyerang", jerseyNumber: 9 },
      { id: "std-17t-2", name: "Ramadhan Sananta", nisn: "002417012", position: "Penyerang", jerseyNumber: 19 },
      { id: "std-17t-3", name: "Beckham Putra", nisn: "002417013", position: "Gelandang Serang", jerseyNumber: 7 },
      { id: "std-17t-4", name: "Rio Fahmi", nisn: "002417014", position: "Bek Kanan", jerseyNumber: 2 },
    ],
  },
  {
    id: "u17-gk",
    ku: "U 17",
    teamName: "Goal Keeper",
    shortName: "U 17 Goal Keeper",
    name: "U 17 Skuad Goal Keeper",
    ageCategory: "Usia 16 - 17 Tahun (Elite Goalkeeper)",
    schedule: "Rabu, Jumat & Minggu • 15:30 WITA",
    field: "Area Gawang Utama",
    headCoach: "Kim Bong-soo",
    students: [
      { id: "std-17gk-1", name: "Ernando Ari", nisn: "002417006", position: "Kiper Utama", jerseyNumber: 1 },
      { id: "std-17gk-2", name: "Adi Satryo", nisn: "002417022", position: "Kiper", jerseyNumber: 21 },
    ],
  },
];

function AttendanceContent() {
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const requestedSessionId = searchParams.get("session_id") || searchParams.get("sessionId");
  const { data: coachSessions = [] } = useCoachSessions();
  const sessionId = useMemo(() => {
    if (requestedSessionId) return requestedSessionId;
    const firstSession = Array.isArray(coachSessions) ? coachSessions[0] : null;
    return firstSession?.id ? String(firstSession.id) : null;
  }, [coachSessions, requestedSessionId]);
  const { data: sessionAttendance } = useCoachSessionAttendance(sessionId);
  const { data: sessionDetail } = useCoachSessionDetail(sessionId);
  const updateSessionAttendance = useUpdateCoachSessionAttendance();

  const user = usePwaUserStore((state) => state.user);
  
  // HANYA true jika aktif sebagai Staff/Employee. Jika Pelatih (coach), isStaff PASTI FALSE!
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // Skuad yang tersedia: Staff = SEMUA KELOMPOK USIA & TIM, Pelatih = HANYA 1 KELOMPOK USIA FIKS (U 12 Tim Utama)
  const availableSquads = useMemo(() => {
    if (isStaff) {
      return ALL_SSB_SQUADS;
    }
    // Pelatih fiks cuma 1 kelompok usia & tim
    return ALL_SSB_SQUADS.filter((s) => s.id === "u12-utama");
  }, [isStaff]);

  // Default selection
  const defaultSquadId = useMemo(() => {
    if (!isStaff) {
      return "u12-utama";
    }
    const queryKelas = searchParams.get("kelas");
    if (queryKelas) {
      const cleanQ = queryKelas.toLowerCase().replace(/^(ku|u)[-\s]?/, "");
      const match = availableSquads.find(
        (s) =>
          s.id.toLowerCase() === queryKelas.toLowerCase() ||
          s.ku.toLowerCase().replace(/\s+/, "") === `u${cleanQ}` ||
          s.id.toLowerCase().includes(cleanQ)
      );
      if (match) return match.id;
    }
    return "u12-utama";
  }, [isStaff, searchParams, availableSquads]);

  const [selectedSquadId, setSelectedSquadId] = useState<string>(defaultSquadId);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);

  // Current active squad
  const baseSquad = useMemo(() => {
    if (!isStaff) {
      return ALL_SSB_SQUADS[0]; // Fiks U 12 Tim Utama
    }
    return ALL_SSB_SQUADS.find((s) => s.id === selectedSquadId) || ALL_SSB_SQUADS[0];
  }, [isStaff, selectedSquadId]);

  const currentSquad = useMemo(() => {
    const apiStudents = getApiStudents(sessionAttendance);
    if (sessionId) {
      const meta = getApiSessionMeta([sessionDetail, sessionAttendance]);
      return {
        ...baseSquad,
        ku: meta.ku,
        teamName: meta.teamName,
        shortName: meta.ku !== "-" && meta.teamName !== "-" ? `${meta.ku} ${meta.teamName}` : "-",
        name: meta.name,
        students: apiStudents,
      };
    }
    return baseSquad;
  }, [baseSquad, sessionAttendance, sessionDetail, sessionId]);

  // Kelompok Usia filter di modal (default ke KU dari squad aktif, misal "U 12")
  const [kuFilter, setKuFilter] = useState<string>(currentSquad.ku);
  const [modalSearch, setModalSearch] = useState("");

  // Sync jika default berubah
  useEffect(() => {
    setSelectedSquadId(defaultSquadId);
  }, [defaultSquadId]);

  // Sync kuFilter saat modal dibuka
  useEffect(() => {
    if (isClassModalOpen) {
      setKuFilter(currentSquad.ku);
    }
  }, [isClassModalOpen, currentSquad.ku]);

  const [searchQuery, setSearchQuery] = useState("");

  // Menyimpan absensi per tim (squadId -> studentId -> status)
  const [attendanceRecords, setAttendanceRecords] = useState<
    Record<string, Record<string, AttendanceStatus>>
  >({});

  // Absensi untuk squad saat ini
  const currentAttendance = useMemo(() => {
    return {
      ...getAttendanceRecordMap(sessionAttendance),
      ...(attendanceRecords[currentSquad.id] || {}),
    };
  }, [attendanceRecords, currentSquad.id, sessionAttendance]);

  // Hitung jumlah Hadir dan Tidak Hadir
  const presentCount = Object.values(currentAttendance).filter((s) => s === "Hadir").length;
  const absentCount = Object.values(currentAttendance).filter((s) => s && s !== "Hadir").length;

  const filteredStudents = useMemo(() => {
    return currentSquad.students.filter(
      (s) =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.nisn.includes(searchQuery)
    );
  }, [currentSquad.students, searchQuery]);

  const handleSetStatus = async (studentId: string, status: AttendanceStatus) => {
    const nextStatus = currentAttendance[studentId] === status ? null : status;

    if (sessionId) {
      try {
        await updateSessionAttendance.mutateAsync({
          sessionId,
          studentId,
          status: toApiAttendanceStatus(nextStatus),
        });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Gagal memperbarui absensi siswa.");
        return;
      }
    }

    setAttendanceRecords((prev) => {
      const squadData = { ...(prev[currentSquad.id] || {}) };
      if (nextStatus === null) {
        delete squadData[studentId];
      } else {
        squadData[studentId] = nextStatus;
      }
      return {
        ...prev,
        [currentSquad.id]: squadData,
      };
    });
  };

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    setIsClassModalOpen(false);
    toast.info(`Memuat daftar presensi: ${squad.shortName}`, {
      description: squad.name,
      duration: 1800,
    });
  };

  const handleSave = () => {
    const unrecordedCount = currentSquad.students.length - Object.keys(currentAttendance).length;
    if (unrecordedCount > 0) {
      toast.warning(
        `${t("coach_std_attendance_toast_unrecorded_1")} ${unrecordedCount} ${t(
          "coach_std_attendance_toast_unrecorded_2"
        )}`,
        {
          description: t("coach_std_attendance_toast_unrecorded_desc"),
        }
      );
      return;
    }
    toast.success(
      `Absensi ${currentSquad.shortName} (${currentSquad.students.length} Pemain) Berhasil Disimpan!`,
      { duration: 2500 }
    );
  };

  // Helper detail visual berdasarkan tipe tim (Tim Utama, Training, Goal Keeper)
  const getTeamBadgeDetails = (teamName: string) => {
    const lower = teamName.toLowerCase();
    if (lower.includes("utama")) {
      return {
        icon: Trophy,
        label: "Tim Utama",
        tag: "Skuad Inti",
        accentBg: "bg-blue-50 text-blue-700 border-blue-200",
        iconBg: "bg-gradient-to-br from-blue-600 to-indigo-700 text-white",
      };
    }
    if (lower.includes("train")) {
      return {
        icon: Flame,
        label: "Training",
        tag: "Pengembangan",
        accentBg: "bg-amber-50 text-amber-800 border-amber-200",
        iconBg: "bg-gradient-to-br from-amber-500 to-orange-600 text-white",
      };
    }
    return {
      icon: ShieldCheck,
      label: "Goal Keeper",
      tag: "Khusus Kiper",
      accentBg: "bg-purple-50 text-purple-700 border-purple-200",
      iconBg: "bg-gradient-to-br from-purple-600 to-violet-700 text-white",
    };
  };

  // Daftar Kelompok Usia unik untuk filter pill di modal (tanpa tanda hubung -)
  const kuOptions = ["ALL", "U 7", "U 10", "U 12", "U 13", "U 15", "U 17"];

  // Filter squads di dalam modal
  const modalFilteredSquads = useMemo(() => {
    return availableSquads.filter((sq) => {
      const matchKu = kuFilter === "ALL" || sq.ku === kuFilter;
      const matchSearch =
        modalSearch === "" ||
        sq.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.shortName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.teamName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.ku.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.headCoach.toLowerCase().includes(modalSearch.toLowerCase());
      return matchKu && matchSearch;
    });
  }, [availableSquads, kuFilter, modalSearch]);

  const todayFormatted = useMemo(() => {
    const apiDate = getApiSessionMeta([sessionDetail, sessionAttendance]).date;
    if (apiDate) {
      const parsedDate = new Date(apiDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        return parsedDate.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    }
    return "-";
  }, [sessionAttendance, sessionDetail]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-36 select-none font-sans">
      {/* 1. TACTICAL DARK HEADER */}
      <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-lg border-b border-[#0D47A1]/50 rounded-b-[32px]">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center space-x-3.5 relative z-10 mb-6">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white tracking-tight">
                {t("coach_std_attendance_title")}
              </h1>
              {isStaff && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-bold text-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-300" />
                  <span>Akses Staff</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-blue-200 font-medium mt-0.5">
              {isStaff
                ? "Kontrol absensi seluruh kelompok usia & tim SSB"
                : t("coach_std_attendance_desc")}
            </p>
          </div>
        </div>

        {/* Form Pemilihan Tanggal & Kelas (Glassmorphism) */}
        <div className="space-y-3 relative z-10">
          <div className="flex space-x-3">
            {/* Tanggal */}
            <div className="flex-1 bg-white/10 border border-white/20 rounded-2xl p-2.5 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                <CalendarDays className="w-4 h-4 text-blue-100" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide">
                  {t("coach_std_attendance_date_label")}
                </span>
                <span className="text-sm font-bold text-white leading-tight">
                  {todayFormatted}
                </span>
              </div>
            </div>

            {/* Kelas / Skuad (Interaktif hanya untuk Staff, Coach tetap statis) */}
            {isStaff && !sessionId ? (
              <button
                type="button"
                onClick={() => {
                  setKuFilter(currentSquad.ku);
                  setIsClassModalOpen(true);
                }}
                className="flex-1 bg-white/10 border border-white/20 hover:bg-white/20 active:scale-[0.98] rounded-2xl p-2.5 flex items-center space-x-3 transition-all cursor-pointer text-left group"
              >
                <div className="w-8 h-8 rounded-xl bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors">
                  <Users className="w-4 h-4 text-blue-100" />
                </div>
                <div className="flex flex-col flex-1 min-w-0 pr-1">
                  <div className="flex items-center space-x-1">
                    <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide truncate">
                      {t("coach_std_attendance_class_label")}
                    </span>
                    <span className="text-[8px] bg-blue-300/30 text-blue-100 px-1 py-0.2 rounded font-bold">
                      Semua
                    </span>
                  </div>
                  <div className="flex items-baseline space-x-1.5 truncate">
                    <span className="text-sm font-bold text-white leading-tight">
                      {currentSquad.ku}
                    </span>
                    <span className="text-[11px] font-medium text-blue-200 truncate">
                      ({currentSquad.teamName})
                    </span>
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-blue-200 group-hover:text-white transition-transform duration-200 flex-shrink-0" />
              </button>
            ) : (
              <div className="flex-1 bg-white/10 border border-white/20 rounded-2xl p-2.5 flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                  <Users className="w-4 h-4 text-blue-100" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide">
                    {t("coach_std_attendance_class_label")}
                  </span>
                  <div className="flex items-baseline space-x-1.5 truncate">
                    <span className="text-sm font-bold text-white leading-tight">
                      {currentSquad.ku}
                    </span>
                    <span className="text-[11px] font-medium text-blue-200 truncate">
                      ({currentSquad.teamName})
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sub-info nama tim aktif */}
          <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 flex items-center justify-between text-[11px] text-blue-100 font-medium">
            <div className="flex items-center space-x-1.5 truncate">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate">{currentSquad.name}</span>
            </div>
            <span className="text-[10px] text-blue-200/80 font-normal flex-shrink-0 ml-2">
              {currentSquad.students.length} Pemain
            </span>
          </div>
        </div>
      </div>

      {/* 2. SUMMARY STATS (FLOATING PILLS) */}
      <div className="px-5 -mt-6 relative z-20 mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {t("coach_attendance_present")}
              </span>
              <span className="text-2xl font-black text-emerald-500 leading-none mt-1">
                {presentCount}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {t("coach_std_attendance_absent_label")}
              </span>
              <span className="text-2xl font-black text-rose-500 leading-none mt-1">
                {absentCount}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-rose-500" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. SEARCH BAR */}
      <div className="px-5 mb-5 relative">
        <div className="absolute inset-y-0 left-8 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          type="text"
          placeholder={`Cari nama pemain di ${currentSquad.shortName}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-200/80 rounded-2xl text-[13px] font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      {/* 4. STUDENT LIST */}
      <div className="px-5 space-y-3">
        {filteredStudents.map((std) => {
          const currentStatus = currentAttendance[std.id];

          return (
            <div
              key={std.id}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_2px_10px_rgb(0,0,0,0.02)] transition-all hover:border-slate-300"
            >
              {/* Info Murid */}
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 font-bold flex items-center justify-center border border-blue-100 flex-shrink-0">
                    {std.jerseyNumber ? `#${std.jerseyNumber}` : std.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-[13px] font-bold text-slate-800 leading-tight">
                      {std.name}
                    </h3>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="text-[10px] text-slate-500 font-medium">
                        NISN: {std.nisn}
                      </span>
                      {std.position && (
                        <span className="text-[9px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          {std.position}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Badge */}
                {currentStatus && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      currentStatus === "Hadir"
                        ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                        : currentStatus === "Sakit"
                        ? "bg-amber-50 text-amber-600 border-amber-200"
                        : currentStatus === "Izin"
                        ? "bg-blue-50 text-blue-600 border-blue-200"
                        : "bg-rose-50 text-rose-600 border-rose-200"
                    }`}
                  >
                    {currentStatus}
                  </span>
                )}
              </div>

              {/* Segmented Control untuk Status */}
              <div className="flex items-center space-x-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100/50">
                {/* Tombol Hadir */}
                <button
                  onClick={() => handleSetStatus(std.id, "Hadir")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Hadir"
                      ? "bg-emerald-500 text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mb-1 ${
                      currentStatus === "Hadir" ? "text-emerald-100" : ""
                    }`}
                  />
                  <span className="text-[9px] font-bold tracking-wide uppercase">
                    {t("coach_attendance_present")}
                  </span>
                </button>

                {/* Tombol Sakit */}
                <button
                  onClick={() => handleSetStatus(std.id, "Sakit")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Sakit"
                      ? "bg-amber-500 text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 mb-1 ${
                      currentStatus === "Sakit" ? "text-amber-100" : ""
                    }`}
                  />
                  <span className="text-[9px] font-bold tracking-wide uppercase">
                    {t("leave_type_sick")}
                  </span>
                </button>

                {/* Tombol Izin */}
                <button
                  onClick={() => handleSetStatus(std.id, "Izin")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Izin"
                      ? "bg-blue-500 text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 mb-1 ${
                      currentStatus === "Izin" ? "text-blue-100" : ""
                    }`}
                  />
                  <span className="text-[9px] font-bold tracking-wide uppercase">
                    {t("leave_type_permit")}
                  </span>
                </button>

                {/* Tombol Alpa */}
                <button
                  onClick={() => handleSetStatus(std.id, "Alpa")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Alpa"
                      ? "bg-rose-500 text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <XCircle
                    className={`w-4 h-4 mb-1 ${
                      currentStatus === "Alpa" ? "text-rose-100" : ""
                    }`}
                  />
                  <span className="text-[9px] font-bold tracking-wide uppercase">
                    {t("leave_type_alpha")}
                  </span>
                </button>
              </div>
            </div>
          );
        })}

        {filteredStudents.length === 0 && (
          <div className="py-12 text-center bg-white rounded-2xl border border-slate-200/60 p-6">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              {t("coach_std_attendance_empty")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Tidak ada data pemain untuk kata kunci tersebut.
            </p>
          </div>
        )}
      </div>

      {/* 5. FLOATING SAVE BUTTON — fixed to bottom */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
        <div className="w-full max-w-md pointer-events-auto">
          <div className="bg-white/80 backdrop-blur-xl border-t border-slate-200/60 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {/* Progress bar */}
            <div className="mb-2.5 flex items-center space-x-3">
              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${currentSquad.students.length > 0 ? (Object.keys(currentAttendance).length / currentSquad.students.length) * 100 : 0}%`,
                    background: Object.keys(currentAttendance).length === currentSquad.students.length
                      ? 'linear-gradient(90deg, #10b981, #059669)'
                      : 'linear-gradient(90deg, #3b82f6, #1d4ed8)',
                  }}
                />
              </div>
              <span className="text-[11px] font-bold text-slate-500 tabular-nums flex-shrink-0">
                {Object.keys(currentAttendance).length}/{currentSquad.students.length}
              </span>
            </div>

            {/* Save button */}
            <button
              onClick={handleSave}
              disabled={Object.keys(currentAttendance).length === 0}
              className={`w-full font-bold py-3.5 rounded-2xl transition-all flex items-center justify-center space-x-2.5 active:scale-[0.97] cursor-pointer ${
                Object.keys(currentAttendance).length === currentSquad.students.length
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-[0_6px_20px_rgba(16,185,129,0.35)] border border-emerald-400/50'
                  : Object.keys(currentAttendance).length > 0
                  ? 'bg-[#0D47A1] hover:bg-blue-800 text-white shadow-[0_6px_20px_rgba(13,71,161,0.3)] border border-blue-500/40'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none'
              }`}
            >
              {Object.keys(currentAttendance).length === currentSquad.students.length ? (
                <Check className="w-5 h-5" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span className="text-[14px]">
                {Object.keys(currentAttendance).length === currentSquad.students.length
                  ? `Simpan Absensi (${currentSquad.shortName}) ✓`
                  : `${t("coach_std_attendance_save_btn")} (${currentSquad.shortName})`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 6. BOTTOM SHEET PEMILIHAN KELOMPOK USIA & TIM (SEPERTI EDIT PROFIL) */}
      {/* ========================================================= */}
      {isStaff && !sessionId && isClassModalOpen && (
        <div className="fixed inset-0 z-[100] flex justify-center pointer-events-auto">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsClassModalOpen(false)}
          />

          {/* Sheet Container: match max-w-md mobile view flush to bottom */}
          <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10">
            <div
              className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[88vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle */}
              <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

              {/* Sheet Header */}
              <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#0D47A1] border border-blue-100 flex items-center justify-center shrink-0 shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                        {kuFilter === "ALL" ? "Daftar Semua Tim SSB" : `Daftar Tim di ${kuFilter}`}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-bold text-[#0D47A1]">
                        Staff
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium">
                      {kuFilter === "ALL"
                        ? "Pilih tim untuk input absensi seluruh kelompok usia"
                        : `Pilih skuad resmi di ${kuFilter} untuk absensi`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Kelompok Usia Pills (Khusus Staff) */}
              <div className="flex items-center border-b border-slate-100 px-5 py-2.5 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
                {kuOptions.map((ku) => {
                  const isActive = kuFilter === ku;
                  return (
                    <button
                      key={ku}
                      type="button"
                      onClick={() => setKuFilter(ku)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1 shrink-0 ${
                        isActive
                          ? "bg-[#0D47A1] text-white shadow-xs ring-2 ring-blue-500/20"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {ku === "ALL" ? (
                        <>
                          <Layers className="w-3 h-3 mr-1 opacity-80" />
                          <span>Semua</span>
                        </>
                      ) : (
                        <span>{ku}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Compact Search Bar */}
              <div className="px-5 py-2.5 border-b border-slate-100 shrink-0 bg-white">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari tim, pelatih, atau kelompok usia..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  {modalSearch && (
                    <button
                      type="button"
                      onClick={() => setModalSearch("")}
                      className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Squads List (Scrollable) */}
              <div className="overflow-y-auto px-5 py-3 space-y-2.5 flex-1">
                {modalFilteredSquads.map((squad) => {
                  const isSelected = squad.id === selectedSquadId;
                  const badgeInfo = getTeamBadgeDetails(squad.teamName);
                  const TeamIcon = badgeInfo.icon;

                  return (
                    <button
                      key={squad.id}
                      type="button"
                      onClick={() => handleSelectSquad(squad)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative overflow-hidden group ${
                        isSelected
                          ? "bg-blue-50/70 border-blue-500 shadow-sm ring-2 ring-blue-500/25"
                          : "bg-white border-slate-200/80 hover:border-blue-300 hover:bg-slate-50/70 hover:shadow-xs"
                      }`}
                    >
                      {/* Badge Themed Icon & Age */}
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 shadow-2xs transition-transform group-hover:scale-105 ${
                          isSelected
                            ? "bg-[#0D47A1] text-white"
                            : badgeInfo.iconBg
                        }`}
                      >
                        <TeamIcon className="w-5 h-5" />
                        <span className="text-[9px] font-black tracking-tight mt-0.5 opacity-90">
                          {squad.ku}
                        </span>
                      </div>

                      {/* Detail Info Skuad */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center space-x-2 min-w-0">
                            <h4
                              className={`text-sm font-bold truncate ${
                                isSelected ? "text-blue-950" : "text-slate-800"
                              }`}
                            >
                              {squad.teamName}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${badgeInfo.accentBg}`}
                            >
                              {badgeInfo.tag}
                            </span>
                          </div>

                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-blue-400 flex items-center justify-center flex-shrink-0" />
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium truncate mb-2">
                          {squad.name}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                          <span className="font-semibold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-md border border-blue-100 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-blue-600" />
                            <span>{squad.schedule.split("•")[0]?.trim()}</span>
                          </span>
                          <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 flex items-center space-x-1 truncate max-w-[130px]">
                            <UserCheck className="w-3 h-3 text-slate-500 flex-shrink-0" />
                            <span className="truncate">{squad.headCoach}</span>
                          </span>
                          <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 flex items-center space-x-1">
                            <Users className="w-3 h-3 text-slate-500" />
                            <span>{squad.students.length} Pemain</span>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {modalFilteredSquads.length === 0 && (
                  <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
                    <Search className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="font-medium text-slate-500">Tidak ada skuad yang cocok</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Coba ubah kata kunci atau pilih kelompok usia lain.
                    </p>
                  </div>
                )}
              </div>

              {/* Sheet Footer (Flush to Bottom) */}
              <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <span className="flex items-center space-x-1.5 font-semibold text-slate-600 text-xs">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Menampilkan {modalFilteredSquads.length} dari {availableSquads.length} Tim
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}

export default function TeacherAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
          Memuat halaman absensi...
        </div>
      }
    >
      <AttendanceContent />
    </Suspense>
  );
}


"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Layers,
  Sparkles,
  Users,
  Trophy,
  Flame,
  ShieldCheck,
  Clock,
  Search,
  X,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { ALL_SSB_SQUADS, type SquadItem } from "../absensi/page";

export type FilterScope = "all" | "weekly" | "monthly";

export const AGE_CATEGORIES = ["U 7", "U 10", "U 12", "U 13", "U 15", "U 17"] as const;

export const TEAM_OPTIONS = [
  {
    id: "utama",
    label: "Tim Utama",
    subLabel: "Skuad Inti Kompetisi",
    icon: Trophy,
    iconBg: "bg-blue-500 text-white",
    activeIconBg: "bg-[#0D47A1] text-white",
  },
  {
    id: "training",
    label: "Training",
    subLabel: "Sesi Pengembangan",
    icon: Flame,
    iconBg: "bg-amber-500 text-white",
    activeIconBg: "bg-amber-600 text-white",
  },
  {
    id: "gk",
    label: "Goal Keeper",
    subLabel: "Khusus Kiper",
    icon: ShieldCheck,
    iconBg: "bg-purple-600 text-white",
    activeIconBg: "bg-purple-700 text-white",
  },
] as const;

export type TeamOptionId = (typeof TEAM_OPTIONS)[number]["id"];

export interface TrainingMaterial {
  id: string;
  title: string;
  dayName?: string;
  dateStr?: string;
  weekIndex?: number; // 0, 1, 2, 3
}

export interface MaterialGroup {
  id: string;
  title: string;
  dateLabel?: string;
  items: TrainingMaterial[];
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function findDayInWeekRange(
  year: number,
  month: number,
  startDay: number,
  endDay: number,
  targetDayOfWeek: number
): number {
  for (let day = startDay; day <= endDay; day++) {
    const testDate = new Date(year, month, day);
    if (testDate.getDay() === targetDayOfWeek) {
      return day;
    }
  }
  return targetDayOfWeek === 3 ? Math.min(startDay + 2, endDay) : Math.min(startDay + 5, endDay);
}

const DEFAULT_MATERIALS: TrainingMaterial[] = [
  {
    id: "mat-1",
    title: "Teknik Dasar Passing & First Touch: Kontrol Kaki Bagian Dalam",
    dayName: "Rabu",
    weekIndex: 0,
  },
  {
    id: "mat-2",
    title: "Dribbling & Ball Mastery: Kontrol Rapat dan Kelincahan Melewati Lawan",
    dayName: "Sabtu",
    weekIndex: 0,
  },
  {
    id: "mat-3",
    title: "Shooting & Finishing: Akurasi Tendangan Punggung Kaki dan Penempatan Sudut",
    dayName: "Rabu",
    weekIndex: 1,
  },
  {
    id: "mat-4",
    title: "Taktik Bertahan: Zonal Marking, Body Shape, dan Disiplin Blok Pertahanan",
    dayName: "Sabtu",
    weekIndex: 1,
  },
  {
    id: "mat-5",
    title: "Transisi Cepat: Menyerang ke Bertahan (Counter-Pressing)",
    dayName: "Rabu",
    weekIndex: 2,
  },
  {
    id: "mat-6",
    title: "Small-Sided Games: Game Simulasi 4v4 & 7v7 dengan Batasan Sentuhan",
    dayName: "Sabtu",
    weekIndex: 2,
  },
  {
    id: "mat-7",
    title: "Set Piece & Corner Kick: Skema Bola Mati dan Umpan Silang",
    dayName: "Rabu",
    weekIndex: 3,
  },
  {
    id: "mat-8",
    title: "Agility & Footwork: Kelincahan Langkah, Koordinasi Tangga, dan Kecepatan Reaksi",
    dayName: "Sabtu",
    weekIndex: 3,
  },
];

// Silabus Kurikulum Khusus berdasarkan Kelompok Usia & Tim
const CURRICULUM_DATA: Record<string, TrainingMaterial[]> = {
  // 1. Goal Keeper (Spesialis Kiper)
  gk: [
    {
      id: "mat-gk-1",
      title: "Teknik Dasar Menangkap: Posisi Tangan W & Kontrol Tangkapan Bola Bawah",
      dayName: "Senin",
      weekIndex: 0,
    },
    {
      id: "mat-gk-2",
      title: "Footwork & Diving: Gerak Kaki Cepat Menuju Sudut Gawang & Jatuhan Aman",
      dayName: "Rabu",
      weekIndex: 0,
    },
    {
      id: "mat-gk-3",
      title: "Distribusi Bola: Lemparan Cepat Overhand & Akurasi Tendangan Volley",
      dayName: "Jumat",
      weekIndex: 1,
    },
    {
      id: "mat-gk-4",
      title: "Antisipasi Bola Silang (Cross Balls) & Komunikasi Memimpin Lini Belakang",
      dayName: "Senin",
      weekIndex: 1,
    },
    {
      id: "mat-gk-5",
      title: "One-on-One Smothering: Mempersempit Sudut Tembak Penyerang Lawan",
      dayName: "Rabu",
      weekIndex: 2,
    },
    {
      id: "mat-gk-6",
      title: "Reflex & Double Saves: Kecepatan Reaksi Jarak Dekat & Recovery Tubuh",
      dayName: "Jumat",
      weekIndex: 2,
    },
    {
      id: "mat-gk-7",
      title: "Penempatan Posisi (Angle Play) Saat Serangan Balik Kilat Lawan",
      dayName: "Senin",
      weekIndex: 3,
    },
    {
      id: "mat-gk-8",
      title: "Simulasi Adu Penalti & Pengambilan Keputusan Bola Rebound",
      dayName: "Rabu",
      weekIndex: 3,
    },
  ],

  // 2. U 7 (Fase Foundation / Grassroots)
  "u7-utama": [
    { id: "mat-u7-1", title: "Pengenalan Bola & Fun Dribbling: Kontrol Ceria Melewati Cone", dayName: "Selasa", weekIndex: 0 },
    { id: "mat-u7-2", title: "Koordinasi Motorik Dasar: Lari Berkelok, Melompat, & Keseimbangan", dayName: "Kamis", weekIndex: 0 },
    { id: "mat-u7-3", title: "Passing Ceria Berpasangan: Mengoper Menggunakan Kaki Terkuat", dayName: "Selasa", weekIndex: 1 },
    { id: "mat-u7-4", title: "Mini Match 3v3 Fun: Pengenalan Arah Gawang & Kerja Sama Tim", dayName: "Kamis", weekIndex: 1 },
    { id: "mat-u7-5", title: "Ball Mastery Dasar: Sentuhan Toe Taps & Bell Touches Ringan", dayName: "Selasa", weekIndex: 2 },
    { id: "mat-u7-6", title: "Game Kucing-Kucingan: Menjaga Bola Tidak Direbut Teman", dayName: "Kamis", weekIndex: 2 },
    { id: "mat-u7-7", title: "Shooting Gawang Kecil: Menendang Bola Diam dengan Target Sasaran", dayName: "Selasa", weekIndex: 3 },
    { id: "mat-u7-8", title: "Festival Fun Football: Simulasi Pertandingan Ceria Antar Siswa", dayName: "Kamis", weekIndex: 3 },
  ],
  "u7-training": [
    { id: "mat-u7t-1", title: "Gerak Lokomotor: Variasi Lari, Jinjit, & Kelincahan Tubuh", dayName: "Selasa", weekIndex: 0 },
    { id: "mat-u7t-2", title: "Sentuhan Pertama: Menghentikan Bola Bergulir Menggunakan Sol Sepatu", dayName: "Kamis", weekIndex: 0 },
    { id: "mat-u7t-3", title: "Dribbling Bebas dalam Kotak: Menjaga Bola Tetap Dekat dengan Kaki", dayName: "Selasa", weekIndex: 1 },
    { id: "mat-u7t-4", title: "Game Tangkap Bola: Reaksi Mendengarkan Peluit Pelatih", dayName: "Kamis", weekIndex: 1 },
    { id: "mat-u7t-5", title: "Passing Sasaran Cone: Akurasi Tendangan Lembut Jarak 3 Meter", dayName: "Selasa", weekIndex: 2 },
    { id: "mat-u7t-6", title: "Latihan Melompat Rintangan Rendah & Menembak Bola", dayName: "Kamis", weekIndex: 2 },
    { id: "mat-u7t-7", title: "Kontrol Bola Berarah: Berbelok Kiri & Kanan dengan Bola", dayName: "Selasa", weekIndex: 3 },
    { id: "mat-u7t-8", title: "Permainan Mini 4v4: Mengenal Lapangan & Garis Tepi", dayName: "Kamis", weekIndex: 3 },
  ],

  // 3. U 10 (Skill & Agility)
  "u10-utama": [
    { id: "mat-u10-1", title: "Passing Pendek Cepat & Kontrol Kaki Bagian Dalam", dayName: "Selasa", weekIndex: 0 },
    { id: "mat-u10-2", title: "Dribbling Kelincahan: Tipuan Tubuh (Body Feint) Melewati Lawan", dayName: "Jumat", weekIndex: 0 },
    { id: "mat-u10-3", title: "Shooting Akurat: Menembak Menggunakan Punggung Kaki ke Sudut", dayName: "Selasa", weekIndex: 1 },
    { id: "mat-u10-4", title: "Taktik Bertahan 1v1: Menahan Lawan (Jockeying) & Tekel Bersih", dayName: "Jumat", weekIndex: 1 },
    { id: "mat-u10-5", title: "Small-Sided Game 5v5: Rotasi Posisi Sederhana & Komunikasi", dayName: "Selasa", weekIndex: 2 },
    { id: "mat-u10-6", title: "Transisi Serang ke Bertahan: Menutup Ruang Gerak Cepat", dayName: "Jumat", weekIndex: 2 },
    { id: "mat-u10-7", title: "Umpan Satu Dua (Wall Pass): Menembus Pertahanan Rapat", dayName: "Selasa", weekIndex: 3 },
    { id: "mat-u10-8", title: "Simulasi Game Turnamen: Mengatur Formasi 2-1-2", dayName: "Jumat", weekIndex: 3 },
  ],
  "u10-training": [
    { id: "mat-u10t-1", title: "Kelincahan Tangga (Speed Ladder) & Kontrol Bola Pertama", dayName: "Rabu", weekIndex: 0 },
    { id: "mat-u10t-2", title: "Ball Mastery Intensif: Inside-Outside & Roll Touch", dayName: "Sabtu", weekIndex: 0 },
    { id: "mat-u10t-3", title: "Passing Berpasangan Dinamis: Mengoper Sambil Bergerak Maju", dayName: "Rabu", weekIndex: 1 },
    { id: "mat-u10t-4", title: "Menendang Bola Pantul (Half-Volley) ke Arah Sasaran", dayName: "Sabtu", weekIndex: 1 },
    { id: "mat-u10t-5", title: "Rondo 3v1: Menjaga Penguasaan Bola di Area Terbatas", dayName: "Rabu", weekIndex: 2 },
    { id: "mat-u10t-6", title: "Fisik & Daya Tahan Kardio dengan Bola Sepak", dayName: "Sabtu", weekIndex: 2 },
    { id: "mat-u10t-7", title: "Dribbling Slalom Kecepatan Tinggi & Eksekusi Tembakan", dayName: "Rabu", weekIndex: 3 },
    { id: "mat-u10t-8", title: "Mini Game 4v4 Tanpa Kiper: Mengutamakan Akurasi Passing", dayName: "Sabtu", weekIndex: 3 },
  ],

  // 4. U 12 (Pre-Tactical & Game Intelligence)
  "u12-utama": [
    { id: "mat-1", title: "Teknik Dasar Passing & First Touch: Kontrol Kaki Bagian Dalam", dayName: "Senin", weekIndex: 0 },
    { id: "mat-2", title: "Dribbling & Ball Mastery: Kontrol Rapat dan Kelincahan Melewati Lawan", dayName: "Rabu", weekIndex: 0 },
    { id: "mat-3", title: "Shooting & Finishing: Akurasi Tendangan Punggung Kaki dan Sudut", dayName: "Jumat", weekIndex: 1 },
    { id: "mat-4", title: "Taktik Bertahan: Zonal Marking, Body Shape, dan Blok Pertahanan", dayName: "Senin", weekIndex: 1 },
    { id: "mat-5", title: "Transisi Cepat: Menyerang ke Bertahan (Counter-Pressing 5 Detik)", dayName: "Rabu", weekIndex: 2 },
    { id: "mat-6", title: "Small-Sided Games: Game Simulasi 7v7 dengan Batasan Sentuhan", dayName: "Jumat", weekIndex: 2 },
    { id: "mat-7", title: "Set Piece & Corner Kick: Skema Bola Mati dan Umpan Silang", dayName: "Senin", weekIndex: 3 },
    { id: "mat-8", title: "Agility & Footwork: Kelincahan Langkah dan Kecepatan Reaksi", dayName: "Rabu", weekIndex: 3 },
  ],
  "u12-training": [
    { id: "mat-12t-1", title: "Kombinasi Passing Segitiga: Mengalirkan Bola Cepat Satu Sentuhan", dayName: "Selasa", weekIndex: 0 },
    { id: "mat-12t-2", title: "Kontrol Dada & Paha: Menguasai Bola Melambung Sebelum Lawan", dayName: "Kamis", weekIndex: 0 },
    { id: "mat-12t-3", title: "Finishing Umpan Tarik (Cutback): Menempatkan Bola di Tiang Jauh", dayName: "Sabtu", weekIndex: 1 },
    { id: "mat-12t-4", title: "Latihan Fisik SAQ: Speed, Agility & Quickness Tanpa Bola", dayName: "Selasa", weekIndex: 1 },
    { id: "mat-12t-5", title: "Rondo 4v2: Pengambilan Keputusan Cepat di Bawah Tekanan", dayName: "Kamis", weekIndex: 2 },
    { id: "mat-12t-6", title: "Teknik Merebut Bola (Interception) Memotong Jalur Operan", dayName: "Sabtu", weekIndex: 2 },
    { id: "mat-12t-7", title: "Umpan Silang (Crossing) dari Sayap Menuju Penyerang Tengah", dayName: "Selasa", weekIndex: 3 },
    { id: "mat-12t-8", title: "Game 6v6 Menyerang Cepat: Maksimal 3 Sentuhan per Pemain", dayName: "Kamis", weekIndex: 3 },
  ],

  // 5. U 13 - U 17 (Kompetisi & Taktik Tinggi)
  "senior-utama": [
    { id: "mat-su-1", title: "Build Up Play dari Belakang: Menghadapi High Pressing Lawan", dayName: "Senin", weekIndex: 0 },
    { id: "mat-su-2", title: "Kombinasi Serangan Sayap & Overlapping Bek Kanan/Kiri", dayName: "Kamis", weekIndex: 0 },
    { id: "mat-su-3", title: "Zonal Marking Kompak: Pengorganisasian Garis Pertahanan 4 Bek", dayName: "Senin", weekIndex: 1 },
    { id: "mat-su-4", title: "Transisi Menyerang Kilat: Umpan Terobosan Membelah Pertahanan", dayName: "Kamis", weekIndex: 1 },
    { id: "mat-su-5", title: "Finishing di Bawah Tekanan: Situasi 2v1 Menghadapi Kiper Lawan", dayName: "Senin", weekIndex: 2 },
    { id: "mat-su-6", title: "Set Piece Ofensif & Defensif: Variasi Corner Kick & Free Kick", dayName: "Kamis", weekIndex: 2 },
    { id: "mat-su-7", title: "Manajemen Ritme Permainan: Ball Retention di Area Pertahanan", dayName: "Senin", weekIndex: 3 },
    { id: "mat-su-8", title: "Simulasi Game Penuh 11v11: Penerapan Formasi 4-3-3 Kompetisi", dayName: "Kamis", weekIndex: 3 },
  ],
  "senior-training": [
    { id: "mat-st-1", title: "Kondisioning Aerobik Intensif & Interval Sprint Khusus Sepak Bola", dayName: "Selasa", weekIndex: 0 },
    { id: "mat-st-2", title: "Long Passing Akurat: Umpan Diagonal Memindahkan Arah Serangan", dayName: "Jumat", weekIndex: 0 },
    { id: "mat-st-3", title: "Duel Udara & Heading: Menghalau Bola Silang di Kotak Penalti", dayName: "Selasa", weekIndex: 1 },
    { id: "mat-st-4", title: "Tekel Meluncur Bersih (Slide Tackle) & Pemulihan Posisi Cepat", dayName: "Jumat", weekIndex: 1 },
    { id: "mat-st-5", title: "Possession Game 6v6 + 2 Netral: Mempertahankan Kepemilikan Bola", dayName: "Selasa", weekIndex: 2 },
    { id: "mat-st-6", title: "Penyelesaian Akhir Bola Rebound & Second Ball Antisipasi", dayName: "Jumat", weekIndex: 2 },
    { id: "mat-st-7", title: "Mobilitas & Fleksibilitas Fisik: Pencegahan Cedera Otot Paha", dayName: "Selasa", weekIndex: 3 },
    { id: "mat-st-8", title: "Game Uji Tanding Internal: Evaluasi Fisik & Taktik Individu", dayName: "Jumat", weekIndex: 3 },
  ],
};

function getCurriculumMaterials(ku: string, team: string): TrainingMaterial[] {
  if (team === "gk") {
    return CURRICULUM_DATA["gk"] || DEFAULT_MATERIALS;
  }
  const kuClean = ku.toLowerCase().replace(/\s+/g, "");
  if (kuClean === "u7") {
    return team === "training" ? CURRICULUM_DATA["u7-training"] : CURRICULUM_DATA["u7-utama"];
  }
  if (kuClean === "u10") {
    return team === "training" ? CURRICULUM_DATA["u10-training"] : CURRICULUM_DATA["u10-utama"];
  }
  if (kuClean === "u12") {
    return team === "training" ? CURRICULUM_DATA["u12-training"] : CURRICULUM_DATA["u12-utama"];
  }
  // U 13, U 15, U 17
  return team === "training" ? CURRICULUM_DATA["senior-training"] : CURRICULUM_DATA["senior-utama"];
}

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

export default function CoachMateriPage() {
  const router = useRouter();

  const user = usePwaUserStore((state) => state.user);
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // Skuad aktif (Staff = bebas pilih tim manapun, Coach = fiks U 12 Tim Utama)
  const [selectedSquadId, setSelectedSquadId] = useState<string>("u12-utama");
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);

  const currentSquad = useMemo<SquadItem>(() => {
    if (!isStaff) {
      return ALL_SSB_SQUADS[0]; // Fiks U 12 Tim Utama
    }
    return ALL_SSB_SQUADS.find((s) => s.id === selectedSquadId) || ALL_SSB_SQUADS[0];
  }, [isStaff, selectedSquadId]);

  // Filter kelompok usia di dalam bottom sheet
  const [kuFilter, setKuFilter] = useState<string>(currentSquad.ku);
  const [modalSearch, setModalSearch] = useState("");

  useEffect(() => {
    if (isSquadModalOpen) {
      setKuFilter(currentSquad.ku);
      setModalSearch("");
    }
  }, [isSquadModalOpen, currentSquad.ku]);

  const kuOptions = ["ALL", "U 7", "U 10", "U 12", "U 13", "U 15", "U 17"];

  const modalFilteredSquads = useMemo(() => {
    return ALL_SSB_SQUADS.filter((sq) => {
      const matchKu = kuFilter === "ALL" || sq.ku === kuFilter;
      const q = modalSearch.toLowerCase().trim();
      const matchSearch =
        q === "" ||
        sq.name.toLowerCase().includes(q) ||
        sq.shortName.toLowerCase().includes(q) ||
        sq.teamName.toLowerCase().includes(q) ||
        sq.ku.toLowerCase().includes(q) ||
        sq.headCoach.toLowerCase().includes(q);
      return matchKu && matchSearch;
    });
  }, [kuFilter, modalSearch]);

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    setIsSquadModalOpen(false);
    toast.info(`Memuat silabus: ${squad.shortName}`, {
      description: `Materi latihan untuk ${squad.name}`,
      duration: 1800,
    });
  };

  // Kurikulum aktif menyesuaikan squad terpilih
  const activeCurriculum = useMemo(() => {
    const ku = currentSquad.ku;
    const teamLower = currentSquad.teamName.toLowerCase();
    const teamKey = teamLower.includes("utama")
      ? "utama"
      : teamLower.includes("train")
      ? "training"
      : "gk";
    return getCurriculumMaterials(ku, teamKey);
  }, [currentSquad]);

  // Default saat pertama dibuka langsung menampilkan "Semua"
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // State untuk melihat detail materi
  const [selectedMaterial, setSelectedMaterial] = useState<TrainingMaterial | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMaterial?.id,
    { title: selectedMaterial?.title }
  );

  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  // Handle click outside dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch coach schedules from backend API
  const { data: apiSchedules } = useCoachSchedules({ sort: "-session_date" });

  // Navigation handlers
  const handlePrevWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  // Label rentang minggu (misal: "8 - 14 Sep 2026")
  const weekRangeTitle = useMemo(() => {
    const start = new Date(currentWeekMonday);
    const end = new Date(currentWeekMonday);
    end.setDate(start.getDate() + 6);

    const startDay = start.getDate();
    const endDay = end.getDate();
    const startMonth = MONTH_SHORT_NAMES[start.getMonth()];
    const endMonth = MONTH_SHORT_NAMES[end.getMonth()];
    const year = end.getFullYear();

    if (start.getMonth() === end.getMonth()) {
      return `${startDay} - ${endDay} ${startMonth} ${year}`;
    }
    return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`;
  }, [currentWeekMonday]);

  // Label bulan (misal: "September 2026")
  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "all") return "Semua";
    if (filterScope === "weekly") return "Mingguan";
    return "Bulanan";
  }, [filterScope]);

  // Grouping materi
  const groupedSections = useMemo<MaterialGroup[]>(() => {
    // -----------------------------------------------------------------------
    // 1. MODE SEMUA: Ambil data 1 periode dengan pembatas di setiap bulannya
    // -----------------------------------------------------------------------
    if (filterScope === "all") {
      const currentYear = new Date().getFullYear();
      const isSecondHalf = new Date().getMonth() >= 6;
      const periodMonths = isSecondHalf
        ? [
            { name: "Juli", shortName: "Jul", monthIndex: 6 },
            { name: "Agustus", shortName: "Agu", monthIndex: 7 },
            { name: "September", shortName: "Sep", monthIndex: 8 },
            { name: "Oktober", shortName: "Okt", monthIndex: 9 },
            { name: "November", shortName: "Nov", monthIndex: 10 },
            { name: "Desember", shortName: "Des", monthIndex: 11 },
          ]
        : [
            { name: "Januari", shortName: "Jan", monthIndex: 0 },
            { name: "Februari", shortName: "Feb", monthIndex: 1 },
            { name: "Maret", shortName: "Mar", monthIndex: 2 },
            { name: "April", shortName: "Apr", monthIndex: 3 },
            { name: "Mei", shortName: "Mei", monthIndex: 4 },
            { name: "Juni", shortName: "Jun", monthIndex: 5 },
          ];

      return periodMonths.map((mObj, mIdx) => {
        const items: TrainingMaterial[] = [];

        // Ambil materi dari API jadwal jika ada di bulan ini
        if (Array.isArray(apiSchedules)) {
          apiSchedules.forEach((sch) => {
            if (sch.session_date) {
              const d = new Date(sch.session_date);
              if (d.getMonth() === mObj.monthIndex) {
                const note = sch.notes?.trim();
                if (note && !items.some((it) => it.title.toLowerCase() === note.toLowerCase())) {
                  items.push({
                    id: `api-${sch.id}`,
                    title: note,
                    dayName: DAY_NAMES[d.getDay()],
                    dateStr: `${d.getDate()} ${mObj.shortName}`,
                  });
                }
              }
            }
          });
        }

        // Ambil kurikulum materi yang teralokasi di bulan ini
        const baseIndex = (mIdx * 2) % activeCurriculum.length;
        const defaultPair = [
          activeCurriculum[baseIndex],
          activeCurriculum[(baseIndex + 1) % activeCurriculum.length],
        ];

        defaultPair.forEach((defItem) => {
          if (!items.some((it) => it.title.toLowerCase() === defItem.title.toLowerCase())) {
            const targetDay = defItem.dayName === "Sabtu" ? 6 : 3;
            const dayNum = findDayInWeekRange(currentYear, mObj.monthIndex, 1, 7, targetDay);
            items.push({
              ...defItem,
              dateStr: `${dayNum} ${mObj.shortName}`,
            });
          }
        });

        const lastDay = new Date(currentYear, mObj.monthIndex + 1, 0).getDate();
        const dateLabel = `1 - ${lastDay} ${mObj.shortName}`;

        return {
          id: `all-month-${mObj.name}`,
          title: `Bulan ${mObj.name}`,
          dateLabel,
          items,
        };
      }).filter((g) => g.items.length > 0);
    }

    // -----------------------------------------------------------------------
    // 2. MODE MINGGUAN: Materi dalam rentang 7 hari aktif
    // -----------------------------------------------------------------------
    if (filterScope === "weekly") {
      const startIso = formatToIsoDate(currentWeekMonday);
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      const endIso = formatToIsoDate(endOfWeek);

      const itemsInWeek: TrainingMaterial[] = [];

      // API schedules matching this week
      if (Array.isArray(apiSchedules)) {
        apiSchedules.forEach((sch) => {
          const sDate = sch.session_date;
          const note = sch.notes?.trim();
          if (sDate >= startIso && sDate <= endIso && note) {
            const d = new Date(sDate);
            const dayName = DAY_NAMES[d.getDay()] || "Latihan";
            itemsInWeek.push({
              id: `api-${sch.id}`,
              title: note,
              dayName,
              dateStr: `${d.getDate()} ${MONTH_SHORT_NAMES[d.getMonth()]}`,
            });
          }
        });
      }

      // Default curriculum for this week slot
      const weekSlot = Math.floor((currentWeekMonday.getDate() - 1) / 7) % 4;
      const weekDefaults = activeCurriculum.filter((m) => m.weekIndex === weekSlot);
      weekDefaults.forEach((item) => {
        if (!itemsInWeek.some((m) => m.title.toLowerCase() === item.title.toLowerCase())) {
          const offset = item.dayName === "Sabtu" ? 5 : 2; // Rabu +2, Sabtu +5
          const itemDate = new Date(currentWeekMonday);
          itemDate.setDate(currentWeekMonday.getDate() + offset);
          itemsInWeek.push({
            ...item,
            dateStr: `${itemDate.getDate()} ${MONTH_SHORT_NAMES[itemDate.getMonth()]}`,
          });
        }
      });

      if (itemsInWeek.length === 0) return [];

      return [
        {
          id: `week-${startIso}`,
          title: weekRangeTitle,
          items: itemsInWeek,
        },
      ];
    }

    // -----------------------------------------------------------------------
    // 3. MODE BULANAN: Materi per minggu dalam 1 bulan
    // -----------------------------------------------------------------------
    const selectedYear = currentMonthDate.getFullYear();
    const selectedMonth = currentMonthDate.getMonth();
    const shortMonth = MONTH_SHORT_NAMES[selectedMonth];
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

    const weekDefs = [
      { index: 0, title: "Minggu 1", dateRange: `1 - 7 ${shortMonth}` },
      { index: 1, title: "Minggu 2", dateRange: `8 - 14 ${shortMonth}` },
      { index: 2, title: "Minggu 3", dateRange: `15 - 21 ${shortMonth}` },
      { index: 3, title: "Minggu 4", dateRange: `22 - ${daysInMonth} ${shortMonth}` },
    ];

    return weekDefs.map((wDef) => {
      const items: TrainingMaterial[] = [];
      const startDay = wDef.index * 7 + 1;
      const endDay = wDef.index === 3 ? daysInMonth : (wDef.index + 1) * 7;

      // Check API schedules
      if (Array.isArray(apiSchedules)) {
        apiSchedules.forEach((sch) => {
          if (sch.session_date) {
            const d = new Date(sch.session_date);
            if (d.getFullYear() === selectedYear && d.getMonth() === selectedMonth) {
              const dayNum = d.getDate();
              const weekIndex = Math.min(Math.floor((dayNum - 1) / 7), 3);
              if (weekIndex === wDef.index) {
                const note = sch.notes?.trim();
                if (note && !items.some((m) => m.title.toLowerCase() === note.toLowerCase())) {
                  items.push({
                    id: `api-${sch.id}`,
                    title: note,
                    dayName: DAY_NAMES[d.getDay()],
                    dateStr: `${d.getDate()} ${shortMonth}`,
                  });
                }
              }
            }
          }
        });
      }

      // Add default materials for this week
      const defaults = activeCurriculum.filter((m) => m.weekIndex === wDef.index);
      defaults.forEach((defItem) => {
        if (!items.some((m) => m.title.toLowerCase() === defItem.title.toLowerCase())) {
          const targetDay = defItem.dayName === "Sabtu" ? 6 : 3;
          const dayNum = findDayInWeekRange(selectedYear, selectedMonth, startDay, endDay, targetDay);
          items.push({
            ...defItem,
            dateStr: `${dayNum} ${shortMonth}`,
          });
        }
      });

      return {
        id: `month-week-${wDef.index}`,
        title: wDef.title,
        dateLabel: wDef.dateRange,
        items,
      };
    }).filter((g) => g.items.length > 0);
  }, [filterScope, currentWeekMonday, currentMonthDate, apiSchedules, weekRangeTitle, activeCurriculum]);

  // Total count
  const totalCount = useMemo(() => {
    return groupedSections.reduce((acc, g) => acc + g.items.length, 0);
  }, [groupedSections]);

  if (selectedMaterial) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
        {/* HEADER UTAMA DETAIL MATERI */}
        <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1 max-w-lg mx-auto w-full">
            <button
              onClick={() => setSelectedMaterial(null)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                Detail Materi Latihan
              </h1>
            </div>
          </div>
        </div>

        {/* DETAIL CONTENT (UI SAMA PERSIS DENGAN SISWA) */}
        <MateriDetailView
          session={{
            id: selectedMaterial.id,
            materi: selectedMaterial.title,
            dayName: selectedMaterial.dayName ? selectedMaterial.dayName.replace(/^Hari\s+/i, "") : "Hari Latihan",
            fullDate: selectedMaterial.dateStr || "Sesi Reguler",
            time: currentSquad.schedule.split("•")[1]?.trim() || "16:00 WITA",
            location: currentSquad.field,
            coach: currentSquad.headCoach,
            ku: `${currentSquad.ku} (${currentSquad.teamName})`,
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />

        <MobileDock />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* HEADER UTAMA */}
      <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto w-full">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                Materi Latihan
              </h1>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                Silabus Sesi SSB
              </p>
            </div>
          </div>

          {/* DROPDOWN FILTERING (Semua, Mingguan, Bulanan) */}
          <div className="relative flex-shrink-0" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap bg-sky-50 hover:bg-sky-100/80 text-sky-600 border-sky-100"
              aria-label="Pilih Mode Filter"
            >
              {filterScope === "all" ? (
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              ) : filterScope === "weekly" ? (
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              ) : (
                <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              )}
              <span className="whitespace-nowrap font-bold">
                {currentScopeLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                  Filter Materi
                </div>

                <button
                  onClick={() => {
                    setFilterScope("all");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "all"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Layers className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Semua</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Seluruh materi kurikulum
                      </span>
                    </div>
                  </div>
                  {filterScope === "all" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("weekly");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "weekly"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Calendar className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Mingguan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Per rentang 7 hari
                      </span>
                    </div>
                  </div>
                  {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("monthly");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "monthly"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <CalendarDays className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Bulanan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Materi dalam satu bulan
                      </span>
                    </div>
                  </div>
                  {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SQUAD SELECTOR CARD (COACH & STAFF) */}
      <div className="bg-white border-b border-slate-100 px-4 sm:px-5 py-2.5 shadow-2xs">
        <div className="max-w-lg mx-auto w-full">
          {isStaff ? (
            <button
              type="button"
              onClick={() => setIsSquadModalOpen(true)}
              className="w-full text-left bg-gradient-to-r from-blue-50/80 via-white to-blue-50/50 hover:from-blue-100/80 hover:to-blue-50 border border-blue-200/90 hover:border-blue-400 rounded-2xl p-2.5 sm:p-3 transition-all shadow-2xs hover:shadow-xs cursor-pointer group flex items-center justify-between gap-3"
            >
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0D47A1] to-blue-600 text-white flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                  <Users className="w-4 h-4" />
                  <span className="text-[8px] font-black tracking-wider uppercase opacity-90 -mt-0.5">
                    {currentSquad.ku}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5 mb-0.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-blue-100/70 border border-blue-200 text-[9px] font-extrabold text-[#0D47A1] flex items-center space-x-1">
                      <Sparkles className="w-2.5 h-2.5 text-blue-600" />
                      <span>Akses Staff</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium truncate">
                      • Ketuk untuk ganti skuad
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                    {currentSquad.ku} <span className="text-[#0D47A1] font-bold">({currentSquad.teamName})</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Pelatih: <span className="text-slate-700 font-semibold">{currentSquad.headCoach}</span> • {currentSquad.students.length} Siswa
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-white group-hover:bg-[#0D47A1] text-[#0D47A1] group-hover:text-white border border-blue-200 text-[11px] font-bold transition-all shrink-0 shadow-2xs">
                <span>Ganti</span>
                <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
              </div>
            </button>
          ) : (
            <div className="w-full bg-slate-50/80 border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-2xs flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-white flex flex-col items-center justify-center shrink-0 shadow-xs">
                  <Trophy className="w-3.5 h-3.5 text-amber-400 mb-0.5" />
                  <span className="text-[9px] font-black tracking-tight leading-none text-white">
                    {currentSquad.ku}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5 mb-0.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 border border-slate-300 text-[9px] font-extrabold text-slate-700 flex items-center space-x-1">
                      <ShieldCheck className="w-2.5 h-2.5 text-slate-600" />
                      <span>Skuad Binaan Anda</span>
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                    {currentSquad.ku} <span className="text-slate-600 font-bold">({currentSquad.teamName})</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Pelatih: <span className="text-slate-700 font-semibold">{currentSquad.headCoach}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0 shadow-2xs">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Pelatih Skuad</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BODY CONTENT */}
      <div className="p-4 sm:p-5 max-w-lg mx-auto w-full space-y-4">
        {/* NAVIGASI RENTANG WAKTU (HANYA MUNCUL DI MODE MINGGUAN & BULANAN) */}
        {filterScope !== "all" && (
          <div className="bg-white border border-slate-100 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-2xs flex items-center justify-between">
            <button
              onClick={filterScope === "weekly" ? handlePrevWeek : handlePrevMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Periode Sebelumnya"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="text-center">
              <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider block">
                {filterScope === "weekly" ? "Rentang Minggu" : "Periode Bulan"}
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight mt-0.5">
                {filterScope === "weekly" ? weekRangeTitle : monthTitle}
              </h2>
            </div>

            <button
              onClick={filterScope === "weekly" ? handleNextWeek : handleNextMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Periode Berikutnya"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* LIST MATERI */}
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                Silabus {currentSquad.ku} • {currentSquad.teamName}
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">
                Filter: {currentScopeLabel} • Pelatih: {currentSquad.headCoach}
              </p>
            </div>
            <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0">
              {totalCount} Materi
            </span>
          </div>

          {groupedSections.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                <BookOpen className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Tidak Ada Materi</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Tidak ada agenda materi latihan pada filter yang dipilih.
                </p>
              </div>
            </div>
          ) : (
            groupedSections.map((group, groupIdx) => (
              <div key={group.id} className="space-y-2.5">
                {/* PENANDA KATEGORI (KIRI: JUDUL + TANGGAL/HARI, KANAN: GARIS PEMBATAS) */}
                {filterScope !== "weekly" && (
                  <div
                    className={`flex items-center gap-2.5 ${
                      groupIdx === 0 ? "pt-1 pb-1" : "pt-4 pb-1"
                    } px-0.5`}
                  >
                    <div className="w-1.5 h-3.5 bg-sky-500 rounded-full flex-shrink-0" />
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        {group.title}
                      </span>
                      {group.dateLabel && (
                        <span className="text-[11px] font-medium text-slate-500">
                          ({group.dateLabel})
                        </span>
                      )}
                    </div>
                    <div className="h-px bg-slate-200/80 flex-1 min-w-[20px]" />
                  </div>
                )}

                {/* DAFTAR CARD (HARI BERADA DI DALAM CARD) */}
                <div className="space-y-2.5">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedMaterial(item)}
                      className="bg-white border border-slate-100 hover:border-sky-300 active:border-sky-500 active:ring-2 active:ring-sky-100 active:bg-sky-50/25 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-xs active:scale-[0.99] transition-all cursor-pointer group flex items-start space-x-3.5 select-none"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 group-hover:bg-sky-100/80 group-active:scale-105 transition-all mt-0.5">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {item.dayName && (
                          <div className="mb-1">
                            <span className="inline-flex items-center text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100 px-2 py-0.5 rounded-md">
                              {item.dayName.replace(/^Hari\s+/i, "")}{item.dateStr ? `, ${item.dateStr}` : ""}
                            </span>
                          </div>
                        )}
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-slate-900 group-active:text-sky-700 leading-snug transition-colors">
                          {item.title}
                        </h4>
                      </div>
                      <div className="flex-shrink-0 self-center">
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SHEET PEMILIHAN KELOMPOK USIA & TIM (SEPERTI EDIT PROFIL) */}
      {/* ========================================================= */}
      {isStaff && isSquadModalOpen && (
        <div className="fixed inset-0 z-[100] flex justify-center pointer-events-auto">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsSquadModalOpen(false)}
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
                        ? "Pilih tim untuk melihat silabus materi seluruh kelompok usia"
                        : `Pilih skuad resmi di ${kuFilter} untuk melihat silabus materi`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSquadModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Kelompok Usia Pills */}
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
                            <span>{squad.students.length} Siswa</span>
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
                    Menampilkan {modalFilteredSquads.length} dari {ALL_SSB_SQUADS.length} Tim
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSquadModalOpen(false)}
                  className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BILAH NAVIGASI RESMI */}
      <MobileDock />
    </div>
  );
}

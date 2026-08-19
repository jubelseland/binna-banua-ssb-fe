import {
  ClipboardCheck,
  CreditCard,
  Trophy,
  BarChart3,
  AlertTriangle,
  Info,
  Presentation,
  FileText,
  CalendarDays,
  Home,
  Calendar,
  Bell,
  User,
  type LucideIcon,
} from "lucide-react";
import type { AuthUser, UserRole } from "@/lib/auth/schemas";

export function homePathForUser(domain: string, user: Pick<AuthUser, "role">) {
  if (user.role === "parent") return `/${domain}/dashboard/orang-tua`;
  if (user.role === "teacher") return `/${domain}/dashboard/pelatih`;
  return `/${domain}/dashboard/siswa`;
}

export function isRoleHomePath(pathname: string) {
  return /\/dashboard\/(siswa|orang-tua|pelatih)\/?$/.test(pathname);
}

export interface DockTab {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
  hasBadge?: boolean;
}

export function getDockTabs(domain: string, role: UserRole): DockTab[] {
  const home = homePathForUser(domain, { role });

  if (role === "parent") {
    return [
      { id: "beranda", label: "Beranda", icon: Home, path: home },
      { id: "spp", label: "SPP", icon: CreditCard, path: `/${domain}/pembayaran` },
      { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${domain}/jadwal` },
      { id: "akun", label: "Akun", icon: User, path: `/${domain}/dashboard/akun` },
    ];
  }

  if (role === "teacher") {
    return [
      { id: "beranda", label: "Beranda", icon: Home, path: home },
      { id: "kelas", label: "Kelas", icon: Presentation, path: `/${domain}/kelas` },
      { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${domain}/jadwal` },
      { id: "akun", label: "Akun", icon: User, path: `/${domain}/dashboard/akun` },
    ];
  }

  return [
    { id: "beranda", label: "Beranda", icon: Home, path: home },
    { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${domain}/jadwal` },
    { id: "notif", label: "Notif", icon: Bell, path: `/${domain}/notifikasi`, hasBadge: true },
    { id: "akun", label: "Akun", icon: User, path: `/${domain}/dashboard/akun` },
  ];
}

export function isDockTabActive(tab: DockTab, pathname: string) {
  if (tab.id === "akun") return pathname.includes("/akun");
  if (tab.id === "jadwal") return pathname.includes("/jadwal");
  if (tab.id === "notif") return pathname.includes("/notifikasi");
  if (tab.id === "spp") return pathname.includes("/pembayaran");
  if (tab.id === "kelas") return pathname.includes("/kelas");
  if (tab.id === "beranda") {
    return (
      pathname.includes("/dashboard/siswa") ||
      pathname.includes("/dashboard/orang-tua") ||
      pathname.includes("/dashboard/pelatih")
    ) && !pathname.includes("/akun");
  }
  return false;
}

export interface RoleMenuItem {
  label: string;
  icon: LucideIcon;
  color: string;
}

export function getHomeMenu(role: UserRole): RoleMenuItem[] {
  if (role === "parent") {
    return [
      { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
      { label: "SPP", icon: CreditCard, color: "text-sky-500" },
      { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
      { label: "Jadwal", icon: CalendarDays, color: "text-blue-600" },
      { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
      { label: "Pelanggaran", icon: AlertTriangle, color: "text-red-500" },
      { label: "Kelas", icon: Presentation, color: "text-orange-500" },
      { label: "Profil SSB", icon: Info, color: "text-sky-600" },
    ];
  }

  if (role === "teacher") {
    return [
      { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
      { label: "Jadwal", icon: CalendarDays, color: "text-blue-600" },
      { label: "Kelas", icon: Presentation, color: "text-orange-500" },
      { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
      { label: "Pelanggaran", icon: AlertTriangle, color: "text-red-500" },
      { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
      { label: "Izin", icon: FileText, color: "text-blue-600" },
      { label: "Profil SSB", icon: Info, color: "text-sky-600" },
    ];
  }

  return [
    { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
    { label: "Izin", icon: FileText, color: "text-blue-600" },
    { label: "SPP", icon: CreditCard, color: "text-sky-500" },
    { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
    { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
    { label: "Kelas", icon: Presentation, color: "text-orange-500" },
    { label: "Profil SSB", icon: Info, color: "text-sky-600" },
    { label: "Pelanggaran", icon: AlertTriangle, color: "text-red-500" },
  ];
}

export function pathForMenuLabel(domain: string, label: string) {
  if (label.includes("Raport") || label.includes("Evaluasi") || label.includes("Nilai")) {
    return `/${domain}/raport`;
  }
  if (label === "Absensi" || label.includes("Kehadiran")) {
    return `/${domain}/absensi`;
  }
  if (label.includes("Izin") || label.includes("Sakit") || label.includes("Ketidakhadiran")) {
    return `/${domain}/izin`;
  }
  if (label.includes("SPP") || label.includes("Transaksi") || label.includes("Pembayaran")) {
    return `/${domain}/pembayaran`;
  }
  if (label.includes("Turnamen") || label.includes("Tournament") || label.includes("Prestasi")) {
    return `/${domain}/turnamen`;
  }
  if (label.includes("Jadwal") || label.includes("Latihan") || label.includes("Materi")) {
    return `/${domain}/jadwal`;
  }
  if (label.includes("Kelas") || label.includes("Kelompok")) {
    return `/${domain}/kelas`;
  }
  if (label.includes("Profil") || label.includes("SSB")) {
    return `/${domain}/profil-ssb`;
  }
  if (label.includes("Pelanggaran") || label.includes("Sanksi")) {
    return `/${domain}/pelanggaran`;
  }
  return null;
}

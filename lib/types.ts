export interface PwaUser {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher"; // "student" = Pemain, "teacher" = Pelatih
  avatar?: string;
  badge?: string; // e.g. "Premium >"
  schoolDomain: string;
  token?: string;
}

export interface SchoolConfig {
  id: string;
  name: string;
  subdomain: string;
  logo: string;
  primaryColor: string;
  accentColor: string;
  tagline: string;
}

export interface ActivityMenuItem {
  id: string;
  label: string;
  iconName: string; // Key untuk merender icon Lucide / React Icons
  color: string;
  badge?: string;
}

export interface StudentStats {
  attendanceRate: number; // e.g., 95.0
  attendanceNote: string; // e.g., "90.0% di Aug-23"
  sppMonthsOwed: number; // e.g., 12
  sppNote: string; // e.g., "Nov-22"
}

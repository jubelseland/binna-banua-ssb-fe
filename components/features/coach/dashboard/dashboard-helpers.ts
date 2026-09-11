import { formatCoachTeams, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import type { DashboardProfile, DashboardRecord } from "./types";

function isEmail(value: unknown): boolean {
  return typeof value === "string" && value.includes("@");
}

function validName(value: unknown) {
  return typeof value === "string" && value.trim() && !isEmail(value) ? value.trim() : null;
}

export function resolveDashboardName(
  user: DashboardRecord | undefined,
  profile: DashboardProfile | undefined,
  isStaff: boolean
) {
  const coachProfile = user?.profiles?.coach;
  const employeeProfile = user?.profiles?.employee;
  const names = isStaff
    ? [profile?.full_name, profile?.employee?.full_name, employeeProfile?.full_name, profile?.name, user?.name]
    : [
        coachProfile?.full_name,
        coachProfile?.name,
        coachProfile?.coach_name,
        profile?.full_name,
        profile?.name,
        profile?.coach?.full_name,
        profile?.coach?.name,
        profile?.employee?.full_name,
        user?.name,
      ];

  const name = names.map(validName).find(Boolean);
  if (name) return name;

  const fallback = user?.email;
  if (isEmail(fallback)) {
    return fallback.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (char: string) => char.toUpperCase());
  }
  return isStaff ? "Staff SSB" : "Pelatih SSB";
}

export function getCoachAgeGroups(profile: DashboardProfile | undefined, isStaff: boolean) {
  if (isStaff) return "Semua Tim & Kelas";

  const rawTeams =
    profile?.teams ||
    profile?.squads ||
    profile?.batches ||
    (profile?.team ? [profile.team] : null) ||
    (profile?.squad ? [profile.squad] : null) ||
    (profile?.batch ? [profile.batch] : null);

  if (Array.isArray(rawTeams) && rawTeams.length > 0) {
    const formatted = formatCoachTeams(rawTeams);
    if (formatted !== "-") return formatted;
  }

  for (const value of [profile?.kelompok_usia, profile?.age_groups, profile?.age_category, profile?.kelas]) {
    if (value) return formatKelompokUsia(String(value));
  }
  return "-";
}

export function getCoachTeamBadges(profile: DashboardProfile | undefined, user: DashboardRecord | undefined) {
  const rawTeams = (profile?.teams || user?.teams || profile?.coach?.teams || []) as DashboardRecord[];
  if (!Array.isArray(rawTeams)) return [];

  const badges: string[] = [];
  rawTeams.forEach((team) => {
    const teamName = typeof team?.name === "string" ? team.name.trim() : "";
    const ageClass =
      typeof team?.age_class === "object"
        ? team.age_class?.name
        : typeof team?.age_class === "string"
        ? team.age_class
        : "";
    const formattedTeam = teamName ? formatKelompokUsia(teamName) : "";
    const formattedAge = ageClass ? formatKelompokUsia(String(ageClass)) : "";

    if (formattedTeam && formattedAge && formattedTeam.toLowerCase() !== formattedAge.toLowerCase()) {
      badges.push(formattedTeam, formattedAge);
    } else if (formattedTeam || formattedAge) {
      badges.push(formattedTeam || formattedAge);
    }
  });

  return Array.from(new Set(badges.filter(Boolean)));
}

export function unwrapRecords(value: unknown): DashboardRecord[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  const data = value as DashboardRecord;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export function getDateRange(days = 30) {
  const today = new Date();
  const date = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  const future = new Date(today);
  future.setDate(today.getDate() + days);
  return { today: date(today), future: date(future) };
}

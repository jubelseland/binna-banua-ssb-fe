/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatCoachTeams, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import type { CoachAccountData } from "./types";

export function resolveAccountApiProfile(
  isStaff: boolean,
  staffApiProfile: any,
  employeeApiProfile: any,
  coachApiProfile: any,
  user: any
): Record<string, any> {
  if (isStaff) {
    const base = staffApiProfile || employeeApiProfile || coachApiProfile;
    const emp =
      (employeeApiProfile as Record<string, any>) ||
      (user?.profiles?.employee as Record<string, any>) ||
      {};
    return {
      ...emp,
      ...(base || {}),
      birth_date: base?.birth_date || emp?.birth_date || null,
      birth_place: base?.birth_place || emp?.birth_place || null,
      join_date: base?.join_date || emp?.join_date || null,
      gender: base?.gender || emp?.gender || null,
      religion: base?.religion || emp?.religion || null,
      phone: base?.phone || emp?.phone || null,
      address: base?.address || emp?.address || null,
      nik: base?.nik || emp?.nik || null,
    };
  }

  // Mode Coach: Gunakan murni data coach dari /api/v1/pwa/coach/me
  const base = coachApiProfile || staffApiProfile;
  const coach =
    (coachApiProfile as Record<string, any>) ||
    (user?.profiles?.coach as Record<string, any>) ||
    {};
  const empFallback = (user?.profiles?.employee as Record<string, any>) || {};

  return {
    ...(empFallback || {}),
    ...(coach || {}),
    ...(base || {}),
    name:
      coach?.full_name ||
      coach?.name ||
      base?.full_name ||
      base?.name ||
      (user?.profiles?.coach as any)?.full_name ||
      (user?.profiles?.coach as any)?.name ||
      user?.name ||
      "Pelatih SSB",
    full_name:
      coach?.full_name ||
      coach?.name ||
      base?.full_name ||
      base?.name ||
      (user?.profiles?.coach as any)?.full_name ||
      (user?.profiles?.coach as any)?.name ||
      user?.name ||
      "Pelatih SSB",
    birth_date:
      base?.birth_date || coach?.birth_date || empFallback?.birth_date || null,
    birth_place:
      base?.birth_place || coach?.birth_place || empFallback?.birth_place || null,
    join_date:
      base?.join_date || coach?.join_date || empFallback?.join_date || null,
    gender: base?.gender || coach?.gender || empFallback?.gender || null,
    religion:
      base?.religion || coach?.religion || empFallback?.religion || null,
    phone: base?.phone || coach?.phone || empFallback?.phone || null,
    address: base?.address || coach?.address || empFallback?.address || null,
    nik: base?.nik || coach?.nik || empFallback?.nik || null,
    license_number:
      coach?.license_number ||
      coach?.license ||
      base?.license_number ||
      base?.license ||
      null,
  };
}

export function mergeAccountProfile(
  user: any,
  apiProfile: any,
  localSavedProfile: any,
  editedProfile: any,
  isStaff: boolean
): Record<string, any> {
  const rawCoach = (user?.profiles?.coach as Record<string, any>) || {};
  const rawEmployee = (user?.profiles?.employee as Record<string, any>) || {};
  const rawApi = (apiProfile as Record<string, any>) || {};
  const rawLocal = (localSavedProfile as Record<string, any>) || {};
  const rawEdited = (editedProfile as Record<string, any>) || {};

  const clean = (obj: Record<string, any>) => {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== "" && v !== "-") {
        out[k] = v;
      }
    }
    return out;
  };

  const mappedLocal: Record<string, any> = {
    ...rawLocal,
    ...(rawLocal.birthDate ? { birth_date: rawLocal.birthDate } : {}),
    ...(rawLocal.birthPlace ? { birth_place: rawLocal.birthPlace } : {}),
    ...(rawLocal.joinDate ? { join_date: rawLocal.joinDate } : {}),
    ...(rawLocal.fullName ? { full_name: rawLocal.fullName } : {}),
    ...(rawLocal.license ? { license_number: rawLocal.license } : {}),
  };

  const mappedEdited: Record<string, any> = {
    ...rawEdited,
    ...(rawEdited.birthDate ? { birth_date: rawEdited.birthDate } : {}),
    ...(rawEdited.birthPlace ? { birth_place: rawEdited.birthPlace } : {}),
    ...(rawEdited.joinDate ? { join_date: rawEdited.joinDate } : {}),
    ...(rawEdited.fullName ? { full_name: rawEdited.fullName } : {}),
    ...(rawEdited.license ? { license_number: rawEdited.license } : {}),
  };

  if (!isStaff) {
    return {
      ...clean(rawEmployee),
      ...clean(rawCoach),
      ...clean(mappedLocal),
      ...clean(rawApi),
      ...(rawCoach.full_name ? { full_name: rawCoach.full_name } : {}),
      ...(rawCoach.name ? { name: rawCoach.name } : {}),
      ...(mappedLocal.birth_date && (!rawApi.birth_date || rawApi.birth_date === "-")
        ? { birth_date: mappedLocal.birth_date }
        : {}),
      ...(mappedLocal.join_date && (!rawApi.join_date || rawApi.join_date === "-")
        ? { join_date: mappedLocal.join_date }
        : {}),
      ...(mappedLocal.nik && (!rawApi.nik || rawApi.nik === "-")
        ? { nik: mappedLocal.nik }
        : {}),
      ...(mappedLocal.address && (!rawApi.address || rawApi.address === "-")
        ? { address: mappedLocal.address }
        : {}),
      ...clean(mappedEdited),
    };
  }

  return {
    ...clean(rawCoach),
    ...clean(rawEmployee),
    ...clean(mappedLocal),
    ...clean(rawApi),
    ...(mappedLocal.birth_date && (!rawApi.birth_date || rawApi.birth_date === "-")
      ? { birth_date: mappedLocal.birth_date }
      : {}),
    ...(mappedLocal.join_date && (!rawApi.join_date || rawApi.join_date === "-")
      ? { join_date: mappedLocal.join_date }
      : {}),
    ...(mappedLocal.nik && (!rawApi.nik || rawApi.nik === "-")
      ? { nik: mappedLocal.nik }
      : {}),
    ...(mappedLocal.address && (!rawApi.address || rawApi.address === "-")
      ? { address: mappedLocal.address }
      : {}),
    ...clean(mappedEdited),
  };
}

export function formatBirthDateDisplay(
  mergedProfile: any,
  localSavedProfile: any,
  user: any,
  editedProfile: any
): string {
  const raw =
    mergedProfile?.birth_date ||
    mergedProfile?.birthdate ||
    mergedProfile?.date_of_birth ||
    mergedProfile?.dob ||
    mergedProfile?.tanggal_lahir ||
    mergedProfile?.tgl_lahir ||
    localSavedProfile?.birthDate ||
    user?.profiles?.coach?.birth_date ||
    user?.profiles?.employee?.birth_date ||
    editedProfile?.birthDate ||
    "1990-04-12";
  if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return raw;
}

export function calculateAgeDisplay(
  mergedProfile: any,
  localSavedProfile: any,
  user: any,
  editedProfile: any
): string {
  const raw =
    mergedProfile?.birth_date ||
    mergedProfile?.birthdate ||
    mergedProfile?.date_of_birth ||
    mergedProfile?.dob ||
    mergedProfile?.tanggal_lahir ||
    mergedProfile?.tgl_lahir ||
    localSavedProfile?.birthDate ||
    user?.profiles?.coach?.birth_date ||
    user?.profiles?.employee?.birth_date ||
    editedProfile?.birthDate ||
    "1990-04-12";
  if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    const today = new Date();
    let age = today.getFullYear() - d.getFullYear();
    const m = today.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
    if (age >= 0 && age < 120) return `${age} tahun`;
  }
  return "-";
}

export function buildCoachData(
  isStaff: boolean,
  coachApiProfile: any,
  mergedProfile: any,
  user: any,
  localSavedProfile: any,
  editedProfile: any,
  birthDateDisplay: string,
  ageDisplay: string
): CoachAccountData {
  const isEmail = (val?: string) => typeof val === "string" && val.includes("@");

  const fullName = (() => {
    if (!isStaff) {
      return (
        (!isEmail(coachApiProfile?.full_name) && coachApiProfile?.full_name ? coachApiProfile.full_name : null) ||
        (!isEmail(coachApiProfile?.name) && coachApiProfile?.name ? coachApiProfile.name : null) ||
        (!isEmail(coachApiProfile?.coach_name) && coachApiProfile?.coach_name ? coachApiProfile.coach_name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.full_name) && (user?.profiles?.coach as any)?.full_name ? (user?.profiles?.coach as any).full_name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.name) && (user?.profiles?.coach as any)?.name ? (user?.profiles?.coach as any).name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.coach_name) && (user?.profiles?.coach as any)?.coach_name ? (user?.profiles?.coach as any).coach_name : null) ||
        (!isEmail(mergedProfile?.full_name) && mergedProfile?.full_name ? mergedProfile.full_name : null) ||
        (!isEmail(mergedProfile?.name) && mergedProfile?.name ? mergedProfile.name : null) ||
        (!isEmail(user?.name) && user?.name ? user.name : null) ||
        (user?.name && isEmail(user.name) ? user.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : null) ||
        "Pelatih SSB"
      );
    }
    return (
      (!isEmail(mergedProfile?.full_name) && mergedProfile?.full_name ? mergedProfile.full_name : null) ||
      (!isEmail(mergedProfile?.employee?.full_name) && mergedProfile?.employee?.full_name ? mergedProfile.employee.full_name : null) ||
      (!isEmail(mergedProfile?.coach?.full_name) && mergedProfile?.coach?.full_name ? mergedProfile.coach.full_name : null) ||
      (!isEmail((user as any)?.full_name) && (user as any)?.full_name ? (user as any).full_name : null) ||
      (!isEmail((user?.profiles?.employee as any)?.full_name) && (user?.profiles?.employee as any)?.full_name ? (user?.profiles?.employee as any).full_name : null) ||
      mergedProfile?.full_name ||
      (!isEmail(mergedProfile?.name) && mergedProfile?.name ? mergedProfile.name : null) ||
      (!isEmail(user?.name) && user?.name ? user.name : null) ||
      (user?.name && isEmail(user.name) ? user.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : null) ||
      "Staff SSB"
    );
  })();

  const joinDate = (() => {
    const raw =
      mergedProfile?.join_date ||
      mergedProfile?.joined_at ||
      mergedProfile?.hire_date ||
      mergedProfile?.hired_at ||
      mergedProfile?.start_date ||
      mergedProfile?.started_at ||
      mergedProfile?.tanggal_masuk ||
      mergedProfile?.tgl_masuk ||
      mergedProfile?.tanggal_bergabung ||
      mergedProfile?.tgl_bergabung ||
      localSavedProfile?.joinDate ||
      user?.profiles?.coach?.join_date ||
      user?.profiles?.employee?.join_date ||
      editedProfile?.joinDate ||
      "2023-01-15";
    if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    return raw;
  })();

  const kelas = (() => {
    const rawTeams =
      mergedProfile?.teams ||
      mergedProfile?.squads ||
      mergedProfile?.batches ||
      (mergedProfile?.team ? [mergedProfile.team] : null) ||
      (mergedProfile?.squad ? [mergedProfile.squad] : null) ||
      (mergedProfile?.batch ? [mergedProfile.batch] : null);

    if (Array.isArray(rawTeams) && rawTeams.length > 0) {
      const formatted = formatCoachTeams(rawTeams);
      if (formatted !== "-") return formatted;
    }
    if (mergedProfile?.kelompok_usia) return formatKelompokUsia(String(mergedProfile.kelompok_usia));
    if (mergedProfile?.age_groups) return formatKelompokUsia(String(mergedProfile.age_groups));
    if (mergedProfile?.age_category) return formatKelompokUsia(String(mergedProfile.age_category));
    if (mergedProfile?.kelas) return formatKelompokUsia(String(mergedProfile.kelas));
    return "-";
  })();

  return {
    fullName,
    email: mergedProfile?.email || user?.email || "-",
    phone:
      mergedProfile?.phone ||
      mergedProfile?.no_hp ||
      mergedProfile?.telepon ||
      user?.profiles?.coach?.phone ||
      "-",
    joinDate,
    kelas,
    specialization:
      mergedProfile?.status === "inactive" || mergedProfile?.status === "Tidak Aktif"
        ? "Tidak Aktif"
        : "Aktif",
    nickname:
      mergedProfile?.nickname ||
      mergedProfile?.nama_panggilan ||
      (mergedProfile?.full_name
        ? mergedProfile.full_name.split(" ")[0]
        : user?.name
        ? user.name.split(" ")[0]
        : "Coach"),
    ssbName: mergedProfile?.ssb_name || "SSB Binna Banua",
    griisId:
      mergedProfile?.employee_number ||
      mergedProfile?.griis_id ||
      mergedProfile?.id_pelatih ||
      mergedProfile?.nip ||
      "-",
    birthPlace: mergedProfile?.birth_place || mergedProfile?.tempat_lahir || "-",
    birthDate: birthDateDisplay,
    age: ageDisplay,
    gender:
      mergedProfile?.gender === "female" ||
      mergedProfile?.gender === "P" ||
      mergedProfile?.gender === "Perempuan"
        ? "Perempuan"
        : "Laki-laki",
    religion: (() => {
      const r = mergedProfile?.religion || mergedProfile?.agama;
      if (!r || r === "-") return "-";
      return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
    })(),
    nik: mergedProfile?.nik || mergedProfile?.no_ktp || "-",
    address: mergedProfile?.address || mergedProfile?.alamat || "-",
    license:
      mergedProfile?.license_number ||
      mergedProfile?.license ||
      mergedProfile?.lisensi ||
      "-",
  };
}

export const resolveGenderVal = (selected: string, existing?: string) => {
  const isFemale =
    selected === "Perempuan" ||
    selected === "female" ||
    selected === "P" ||
    selected?.toLowerCase() === "perempuan";

  const ex = (existing || "").toString().trim().toLowerCase();
  if (ex === "p" || ex === "l") {
    return isFemale ? "P" : "L";
  }
  if (ex === "female" || ex === "male") {
    return isFemale ? "female" : "male";
  }
  if (ex.includes("perempuan") || ex.includes("laki")) {
    return isFemale ? "Perempuan" : "Laki-laki";
  }
  if (selected === "Laki-laki" || selected === "Perempuan") {
    return selected;
  }
  return isFemale ? "Perempuan" : "Laki-laki";
};

export const sanitizeVal = (val?: string) => {
  if (!val || val.trim() === "-" || val.trim() === "null" || val.trim() === "undefined") return "";
  return val.trim();
};

export const normalizeReligion = (val?: string) => {
  const raw = (val || "").trim().toLowerCase();
  if (!raw || raw === "-") return "islam";
  if (raw.includes("kristen")) return "kristen";
  if (raw.includes("katolik")) return "katolik";
  if (raw.includes("hindu")) return "hindu";
  if (raw.includes("buddha") || raw.includes("budha")) return "buddha";
  if (raw.includes("konghucu") || raw.includes("khonghucu")) return "konghucu";
  if (raw.includes("islam")) return "islam";
  return raw;
};

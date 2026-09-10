import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  Megaphone,
  Presentation,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { RolePathPrefix } from "@/lib/nav/role-nav";
import type { PwaNotification } from "./notifications.schemas";

export type NotificationKind =
  | "tournament"
  | "payment"
  | "schedule"
  | "report"
  | "announcement"
  | "injury"
  | "leave"
  | "class"
  | "team"
  | "general";

export type NotificationVisual = {
  kind: NotificationKind;
  labelKey:
    | "student_notif_cat_tournament"
    | "student_notif_cat_payment"
    | "student_notif_cat_schedule"
    | "student_notif_cat_report"
    | "student_notif_cat_announcement"
    | "student_notif_cat_injury"
    | "student_notif_cat_leave"
    | "student_notif_cat_class"
    | "student_notif_cat_team"
    | "student_notif_cat_general";
  icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
  accentClass: string;
};

const VISUALS: Record<NotificationKind, NotificationVisual> = {
  tournament: {
    kind: "tournament",
    labelKey: "student_notif_cat_tournament",
    icon: Trophy,
    badgeClass: "border-amber-200/80 bg-amber-50 text-amber-800",
    iconClass: "border-amber-200/70 bg-amber-50 text-amber-600",
    accentClass: "bg-amber-400",
  },
  payment: {
    kind: "payment",
    labelKey: "student_notif_cat_payment",
    icon: CreditCard,
    badgeClass: "border-rose-100 bg-rose-50 text-rose-700",
    iconClass: "border-rose-100 bg-rose-50 text-rose-600",
    accentClass: "bg-rose-400",
  },
  schedule: {
    kind: "schedule",
    labelKey: "student_notif_cat_schedule",
    icon: CalendarDays,
    badgeClass: "border-sky-100 bg-sky-50 text-sky-700",
    iconClass: "border-sky-100 bg-sky-50 text-sky-600",
    accentClass: "bg-sky-400",
  },
  report: {
    kind: "report",
    labelKey: "student_notif_cat_report",
    icon: BarChart3,
    badgeClass: "border-emerald-100 bg-emerald-50 text-emerald-700",
    iconClass: "border-emerald-100 bg-emerald-50 text-emerald-600",
    accentClass: "bg-emerald-400",
  },
  announcement: {
    kind: "announcement",
    labelKey: "student_notif_cat_announcement",
    icon: Megaphone,
    badgeClass: "border-indigo-100 bg-indigo-50 text-indigo-700",
    iconClass: "border-indigo-100 bg-indigo-50 text-indigo-600",
    accentClass: "bg-indigo-400",
  },
  injury: {
    kind: "injury",
    labelKey: "student_notif_cat_injury",
    icon: AlertTriangle,
    badgeClass: "border-orange-100 bg-orange-50 text-orange-700",
    iconClass: "border-orange-100 bg-orange-50 text-orange-600",
    accentClass: "bg-orange-400",
  },
  leave: {
    kind: "leave",
    labelKey: "student_notif_cat_leave",
    icon: FileText,
    badgeClass: "border-blue-100 bg-blue-50 text-blue-700",
    iconClass: "border-blue-100 bg-blue-50 text-blue-600",
    accentClass: "bg-blue-400",
  },
  class: {
    kind: "class",
    labelKey: "student_notif_cat_class",
    icon: Presentation,
    badgeClass: "border-cyan-100 bg-cyan-50 text-cyan-700",
    iconClass: "border-cyan-100 bg-cyan-50 text-cyan-600",
    accentClass: "bg-cyan-400",
  },
  team: {
    kind: "team",
    labelKey: "student_notif_cat_team",
    icon: Users,
    badgeClass: "border-violet-100 bg-violet-50 text-violet-700",
    iconClass: "border-violet-100 bg-violet-50 text-violet-600",
    accentClass: "bg-violet-400",
  },
  general: {
    kind: "general",
    labelKey: "student_notif_cat_general",
    icon: Bell,
    badgeClass: "border-slate-200 bg-slate-50 text-slate-600",
    iconClass: "border-slate-200 bg-slate-50 text-slate-500",
    accentClass: "bg-slate-400",
  },
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function localize(value: unknown, language: "id" | "en" = "id") {
  if (typeof value === "string" && value.trim()) return value.trim();
  const record = asRecord(value);
  if (!record) return null;
  return pickString(record[language], language === "id" ? record.en : record.id, record.id, record.en);
}

function nestedData(notification: PwaNotification) {
  return asRecord(notification.data);
}

export function getNotificationTitle(
  notification: PwaNotification,
  fallback: string,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  return (
    localize(notification.title, language) ||
    localize(data?.title, language) ||
    localize(data?.heading, language) ||
    localize(data?.subject, language) ||
    fallback
  );
}

export function getNotificationBody(
  notification: PwaNotification,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  return (
    localize(notification.body, language) ||
    localize(notification.message, language) ||
    localize(notification.content, language) ||
    localize(notification.description, language) ||
    localize(data?.body, language) ||
    localize(data?.message, language) ||
    localize(data?.content, language) ||
    localize(data?.description, language)
  );
}

export function isNotificationUnread(notification: PwaNotification) {
  if (notification.is_read === true) return false;
  if (notification.is_read === false) return true;

  const status = `${notification.status ?? ""}`.toLocaleLowerCase("id-ID");
  if (["read", "dibaca", "sudah_dibaca", "sudah dibaca"].includes(status)) return false;
  if (["unread", "belum_dibaca", "belum dibaca"].includes(status)) return true;
  return !notification.read_at;
}

function collectTypeHints(notification: PwaNotification) {
  const data = nestedData(notification);
  return [
    notification.type,
    notification.category,
    notification.notification_type,
    notification.kind,
    data?.type,
    data?.category,
    data?.notification_type,
    data?.kind,
    notification.title,
    getNotificationBody(notification),
    getRawNotificationLink(notification),
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase("id-ID");
}

function matchKind(haystack: string): NotificationKind | null {
  if (/(turnamen|tournament|prestasi|roster)/.test(haystack)) return "tournament";
  if (/(spp|tagihan|pembayaran|payment|keuangan|bill)/.test(haystack)) return "payment";
  if (/(jadwal|lapangan|latihan|schedule|agenda)/.test(haystack)) return "schedule";
  if (/(raport|report|penilaian|evaluasi)/.test(haystack)) return "report";
  if (/(pengumuman|announcement|info ssb)/.test(haystack)) return "announcement";
  if (/(cidera|cedera|injury)/.test(haystack)) return "injury";
  if (/(izin|sakit|leave)/.test(haystack)) return "leave";
  if (/(kelas|class|batch)/.test(haystack)) return "class";
  if (/(tim|team|squad)/.test(haystack)) return "team";
  return null;
}

export function getNotificationKind(notification: PwaNotification): NotificationKind {
  const data = nestedData(notification);
  const typed = [
    notification.type,
    notification.category,
    notification.notification_type,
    notification.kind,
    data?.type,
    data?.category,
    data?.notification_type,
    data?.kind,
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase("id-ID");

  return matchKind(typed) || matchKind(collectTypeHints(notification)) || "general";
}

export function getNotificationVisual(notification: PwaNotification) {
  return VISUALS[getNotificationKind(notification)];
}

function getRawNotificationLink(notification: PwaNotification) {
  const data = nestedData(notification);
  return pickString(
    notification.link,
    notification.url,
    notification.action_url,
    data?.link,
    data?.url,
    data?.action_url,
    data?.cta_url,
    data?.target_url,
  );
}

function extractAppPath(value: string) {
  try {
    const url = new URL(value);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}

export function normalizeNotificationHref(raw: string | null | undefined) {
  if (!raw?.trim()) return null;
  const value = raw.trim();
  if (value === "#" || value === "null" || value === "undefined") return null;

  if (/^(https?:|ssb:|app:)/i.test(value)) {
    const path = extractAppPath(value.replace(/^(ssb|app):\/\//i, "https://local/"));
    if (!path || path === "/") return null;
    return path;
  }

  if (value.startsWith("/")) return value;
  if (/^(siswa|pelatih|orang-tua)\//.test(value)) return `/${value}`;
  return null;
}

function relatedId(notification: PwaNotification, keys: string[]) {
  const data = nestedData(notification);
  const record = notification as Record<string, unknown>;
  for (const key of keys) {
    const value = pickString(record[key], data?.[key]);
    if (value) return encodeURIComponent(value);
  }
  return null;
}

function coerceRoleHref(path: string, prefix: RolePathPrefix) {
  if (prefix !== "/pelatih") return path;
  if (path.startsWith("/pelatih/cidera/")) return "/pelatih/cidera";
  if (path === "/pelatih/turnamen" || path.startsWith("/pelatih/turnamen/")) return "/pelatih/dashboard";
  if (path === "/pelatih/pembayaran" || path.startsWith("/pelatih/pembayaran/")) return "/pelatih/dashboard";
  if (path === "/pelatih/raport" || path.startsWith("/pelatih/raport/")) return "/pelatih/kelas";
  if (path === "/pelatih/tim" || path.startsWith("/pelatih/tim/")) return "/pelatih/kelas";
  return path;
}

function remapRoleHref(path: string, prefix: RolePathPrefix) {
  if (!/^\/(siswa|pelatih|orang-tua)(\/|$)/.test(path)) return path;
  return coerceRoleHref(path.replace(/^\/(siswa|pelatih|orang-tua)/, prefix), prefix);
}

function hrefFromKind(notification: PwaNotification, prefix: RolePathPrefix) {
  const kind = getNotificationKind(notification);
  const slug = relatedId(notification, ["slug", "tournament_slug", "achievement_slug"]);
  const id = relatedId(notification, [
    "related_id",
    "resource_id",
    "tournament_id",
    "achievement_id",
    "bill_id",
    "report_id",
    "announcement_id",
    "injury_id",
    "leave_id",
    "class_id",
    "team_id",
  ]);

  switch (kind) {
    case "tournament":
      if (prefix === "/pelatih") return `${prefix}/dashboard`;
      return slug ? `${prefix}/turnamen/${slug}` : id ? `${prefix}/turnamen/${id}` : `${prefix}/turnamen`;
    case "payment":
      return prefix === "/pelatih" ? `${prefix}/dashboard` : `${prefix}/pembayaran`;
    case "schedule":
      return `${prefix}/jadwal`;
    case "report":
      return prefix === "/pelatih" ? `${prefix}/kelas` : `${prefix}/raport`;
    case "announcement":
      return `${prefix}/pengumuman/${id || notification.id}`;
    case "injury":
      if (prefix === "/pelatih") return `${prefix}/cidera`;
      return id ? `${prefix}/cidera/${id}` : `${prefix}/cidera`;
    case "leave":
      return `${prefix}/izin`;
    case "class":
      return `${prefix}/kelas`;
    case "team":
      return prefix === "/pelatih" ? `${prefix}/kelas` : `${prefix}/tim`;
    default:
      return null;
  }
}

export function getNotificationHref(
  notification: PwaNotification,
  prefix: RolePathPrefix = "/siswa",
) {
  const raw = normalizeNotificationHref(getRawNotificationLink(notification));
  if (raw) return remapRoleHref(raw, prefix);
  return hrefFromKind(notification, prefix);
}

export function getNotificationActionLabel(
  notification: PwaNotification,
  fallback: string,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  return (
    localize(notification.action_label, language) ||
    localize(notification.cta_label, language) ||
    localize(data?.action_label, language) ||
    localize(data?.cta_label, language) ||
    localize(data?.button_label, language) ||
    fallback
  );
}

export function formatNotificationTime(
  value: string | null | undefined,
  language: "id" | "en",
) {
  if (!value) return language === "id" ? "Baru saja" : "Just now";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return language === "id" ? "Baru saja" : "Just now";

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60_000));
  if (minutes < 1) return language === "id" ? "Baru saja" : "Just now";
  if (minutes < 60) {
    return language === "id" ? `${minutes} menit lalu` : `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return language === "id" ? `${hours} jam lalu` : `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) {
    const time = new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
    return language === "id" ? `Kemarin, ${time}` : `Yesterday, ${time}`;
  }

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function markNotificationRead(notification: PwaNotification): PwaNotification {
  return {
    ...notification,
    status: "read",
    is_read: true,
    read_at: notification.read_at || new Date().toISOString(),
  };
}

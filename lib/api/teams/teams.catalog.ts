import { getSquadStudentPhoto, getSquadStudentKey } from "@/lib/api/squads/squads.catalog";
import type { SquadStudent } from "@/lib/api/squads/squads.schemas";
import {
  studentTeamApiSchema,
  studentTeamSchema,
  type CoachAssignment,
  type StudentTeam,
  type StudentTeamApi,
  type TeamCoach,
  type TeamPlayer,
} from "./teams.schemas";

export type TeamCurrentUser = {
  id?: string | null;
  name?: string | null;
  studentId?: string | null;
};

function namesMatch(left?: string | null, right?: string | null) {
  const a = left?.trim().toLowerCase();
  const b = right?.trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  return a.startsWith(`${b} `) || b.startsWith(`${a} `);
}

function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isUuidLike(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

function isAssignmentActive(assignment: CoachAssignment, day: string) {
  const start = assignment.starts_at?.trim();
  if (!start) return false;
  const end = assignment.ends_at?.trim() || start;
  return start <= day && day <= end;
}

function coachFromAssignment(assignment: CoachAssignment): TeamCoach | null {
  const name = assignment.coach_profile?.employee?.full_name?.trim();
  if (!name) return null;
  return {
    id: assignment.coach_profile?.id,
    name,
    role: assignment.assignment_type || null,
    photo_url:
      assignment.coach_profile?.photo_path ||
      assignment.coach_profile?.employee?.photo_path ||
      null,
  };
}

function pickCoachFromAssignments(assignments: CoachAssignment[]): TeamCoach | null {
  if (!assignments.length) return null;

  const today = todayIsoDate();
  const active = assignments.filter((item) => isAssignmentActive(item, today));
  const pool = (active.length ? active : assignments).slice().sort((a, b) => {
    return (b.starts_at || "").localeCompare(a.starts_at || "");
  });

  const preferred =
    pool.find((item) => item.assignment_type_code === "head") || pool[0];

  return preferred ? coachFromAssignment(preferred) : null;
}

function getAgeClassLabel(raw: StudentTeamApi) {
  const nested = raw.age_class;
  if (typeof nested === "string" && nested.trim() && !isUuidLike(nested)) {
    return nested.trim();
  }
  if (nested && typeof nested === "object") {
    const label = nested.name?.trim() || nested.code?.trim();
    if (label && !isUuidLike(label)) return label;
  }
  return null;
}

export function pickTeamCoach(raw: StudentTeamApi): TeamCoach | null {
  if (raw.coach?.name?.trim()) return raw.coach;
  const fromAssignments = pickCoachFromAssignments(raw.coach_assignments ?? []);
  if (fromAssignments) return fromAssignments;
  const fallback = raw.coach_name?.trim();
  return fallback ? { name: fallback } : null;
}

export function normalizeStudentTeam(raw: unknown): StudentTeam | null {
  if (raw == null) return null;
  const parsed = studentTeamApiSchema.parse(raw);
  const coach = pickTeamCoach(parsed);
  return studentTeamSchema.parse({
    id: parsed.id,
    name: parsed.name,
    age_class: getAgeClassLabel(parsed),
    description: parsed.description,
    coach,
    coach_name: coach?.name ?? parsed.coach_name,
    players: parsed.players ?? [],
  });
}

export function toTeamPlayerFromSquad(student: SquadStudent, index: number): TeamPlayer {
  return {
    id: getSquadStudentKey(student, index),
    student_id: student.id,
    name: student.name,
    photo_url: getSquadStudentPhoto(student),
    position: null,
    number: null,
    is_captain: false,
    is_me: false,
  };
}

export function getTeamCoachName(team: StudentTeam) {
  return team.coach?.name || team.coach_name || null;
}

export function getTeamCoachRole(team: StudentTeam) {
  return team.coach?.role || null;
}

export function isCurrentTeamPlayer(player: TeamPlayer, current?: TeamCurrentUser | null) {
  if (player.is_me) return true;
  if (!current) return false;

  const ids = [current.id, current.studentId].filter(Boolean).map(String);
  if (ids.includes(player.id) || (player.student_id && ids.includes(player.student_id))) {
    return true;
  }

  return namesMatch(player.name, current.name);
}

export function sortRosterWithCurrentFirst(
  players: TeamPlayer[],
  current?: TeamCurrentUser | null
) {
  return [...players].sort((a, b) => {
    const aMe = isCurrentTeamPlayer(a, current);
    const bMe = isCurrentTeamPlayer(b, current);
    if (aMe === bMe) return 0;
    return aMe ? -1 : 1;
  });
}

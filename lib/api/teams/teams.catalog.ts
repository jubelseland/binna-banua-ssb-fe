import type { StudentTeam, TeamPlayer } from "./teams.schemas";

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

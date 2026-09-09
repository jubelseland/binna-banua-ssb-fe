import { resolveMediaUrl } from "@/lib/api/achievements/achievements.catalog";
import type { SquadStudent } from "./squads.schemas";

export function getSquadStudentPhoto(student: SquadStudent) {
  return resolveMediaUrl(student.photo_url ?? student.photo_path);
}

import type { StudentTeam } from "@/lib/api/teams/teams.schemas";
import { getAgeClassKit } from "@/lib/api/teams/teams.catalog";
import { useTranslation } from "@/store/i18n-store";

interface ClassHeroCardProps {
  team: StudentTeam;
  staffCount: number;
  studentCount: number | null;
}

export function ClassHeroCard({ team, staffCount, studentCount }: ClassHeroCardProps) {
  const { t } = useTranslation();
  const kit = getAgeClassKit(team.age_class);
  const isActive = team.is_active !== false;

  return (
    <section
      className="relative overflow-hidden rounded-[28px] bg-[#071A32] text-white shadow-[0_20px_44px_rgba(7,26,50,0.3)]"
      aria-label={team.name}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.07)_0%,transparent_38%,transparent_62%,rgba(255,255,255,0.04)_100%)]"
        aria-hidden="true"
      />
      <div
        className="absolute top-6 bottom-8 left-0 w-1.5 rounded-r-full bg-[#D4A017]"
        aria-hidden="true"
      />

      <div className="relative z-10 px-5 pt-5 pb-4 pl-6">
        <div className="flex items-stretch gap-4">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-bold tracking-[0.22em] text-[#E4C15A] uppercase">
                {t("student_class_eyebrow")}
              </p>
              {isActive ? (
                <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.18)]" />
              ) : (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-white/70 uppercase">
                  {t("student_class_inactive_badge")}
                </span>
              )}
            </div>

            <h2 className="mt-3 truncate text-[26px] leading-none font-black tracking-[0.04em] uppercase">
              {team.name}
            </h2>

            {kit?.number ? null : (
              <p className="mt-2 text-xs font-medium text-white/55">
                {kit?.label || t("student_class_age_unknown")}
              </p>
            )}

            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <span className="inline-flex items-center rounded-full border border-white/12 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                {`${staffCount} ${t("student_class_staff_count")}`}
              </span>
              {studentCount == null ? null : (
                <span className="inline-flex items-center rounded-full border border-white/12 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {`${studentCount} ${t("student_class_teammates_count")}`}
                </span>
              )}
            </div>
          </div>

          {kit?.number ? (
            <div className="flex w-19 shrink-0 flex-col items-center justify-center rounded-[22px] border border-white/12 bg-white/8 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <span className="text-[9px] font-bold tracking-[0.28em] text-[#E4C15A]">
                {kit.prefix}
              </span>
              <span className="-mt-0.5 text-[40px] leading-none font-black tabular-nums">
                {kit.number}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative h-3.5 bg-[#1F8A52]" aria-hidden="true">
        <div className="absolute inset-x-6 top-1/2 h-px -translate-y-px bg-white/35" />
      </div>
    </section>
  );
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowClockwiseIcon as Rerun } from "@phosphor-icons/react/dist/ssr/ArrowClockwise";
import { CalendarCheckIcon as Calendar } from "@phosphor-icons/react/dist/ssr/CalendarCheck";
import { CircleNotchIcon as Spinner } from "@phosphor-icons/react/dist/ssr/CircleNotch";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Hint } from "@/shared/components/hint";
import { Modal } from "@/shared/components/modal";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Link } from "@/i18n/navigation";
import { ApiError, api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { ENGINES, TIME_ZONE, type EngineKey } from "@/shared/constants";
import { trialDaysLeft } from "@/shared/helpers/billing";
import { formatWeekdayDate } from "@/shared/helpers/dates";
import { isTracked } from "@/shared/helpers/prompts";
import { cn } from "@/shared/helpers/utils";
import { useCurrentProject } from "@/shared/hooks/use-current-project";
import { useRerun } from "@/shared/hooks/use-rerun";
import type { Project, RerunState } from "@/shared/types/api";

/**
 * In the bar of every page of a project (the user, 30 Nov 2026: "rerun or time for next run is not showing up"): when the
 * timer checks it next, or that a trial is checked once with the way to the plans; and the rerun, up to ten questions
 * asked again now, once a day on Pro (their choice). Nothing outside a project.
 */
export function CheckStatus() {
  const project = useCurrentProject();
  if (!project) return null;
  return <ProjectCheckStatus project={project} />;
}

function ProjectCheckStatus({ project }: { project: Project }) {
  const t = useTranslations("Rerun");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? TIME_ZONE;
  const { data: state } = useRerun(project.id);
  const [open, setOpen] = useState(false);
  const running = state?.rerun?.status === "running" || state?.rerun?.status === "analyzing";

  const status = project.billing.status;
  // Not checked again by itself: why, with the way to the plans (the user, 2 Dec 2026: a trial shows its days left)
  const idle =
    status === "trial"
      ? { label: t("trialLeft", { days: trialDaysLeft(project.billing) }), hint: t("trialHint") }
      : status === "trial_ended"
        ? { label: t("trialEnded"), hint: t("trialHint") }
        : status === "unpaid" || status === "canceled"
          ? { label: t("paused"), hint: t("pausedHint") }
          : { label: t("checkedOnce"), hint: t("checkedOnceHint") };

  return (
    <div className="flex items-center gap-2">
      {project.nextCheckAt ? (
        <Hint text={t("nextCheckHint", { date: formatWeekdayDate(project.nextCheckAt, locale, timeZone) })} className="hidden md:inline-flex">
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
            <Calendar aria-hidden className="size-4 shrink-0" />
            <NextCheckIn at={project.nextCheckAt} />
          </span>
        </Hint>
      ) : (
        <Hint text={idle.hint} className="hidden md:inline-flex">
          {(describedBy) => (
            <Link aria-describedby={describedBy} href={`/projects/${project.id}/settings/plan`} className="flex items-center gap-1.5 rounded-md px-1 text-sm text-muted-foreground hover:text-foreground">
              <Calendar aria-hidden className="size-4 shrink-0" />
              {idle.label}
            </Link>
          )}
        </Hint>
      )}
      {/* Navy, the brand's color, apart from the workspace's black buttons (the user's choice, 2 Dec 2026) */}
      <Button variant="brand" size="sm" onClick={() => setOpen(true)} disabled={!state}>
        {running ? <Spinner aria-hidden className="animate-spin" data-icon="inline-start" /> : <Rerun aria-hidden data-icon="inline-start" />}
        {running && state?.rerun ? t("running", { answered: state.rerun.answered, total: state.rerun.total }) : t("button")}
      </Button>
      {open && state && <RerunDialog project={project} state={state} onClose={() => setOpen(false)} />}
    </div>
  );
}

function RerunDialog({ project, state, onClose }: { project: Project; state: RerunState; onClose: () => void }) {
  const t = useTranslations("Rerun");
  const tEngines = useTranslations("Engines");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? TIME_ZONE;
  const queryClient = useQueryClient();
  const router = useRouter();
  const [chosen, setChosen] = useState<string[]>([]);
  const prompts = useQuery({ queryKey: queryKeys.prompts(project.id), queryFn: () => api.getPrompts(project.id), enabled: state.canStart });
  const start = useMutation({
    mutationFn: () => api.startRerun(project.id, chosen),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.rerun(project.id) });
      onClose();
      // The Overview's card shows it running
      router.refresh();
    },
  });
  const failed = start.error instanceof ApiError ? start.error.message : start.error ? "generic" : null;
  const tracked = (prompts.data ?? []).filter(isTracked);
  const toggle = (id: string) => setChosen((current) => (current.includes(id) ? current.filter((one) => one !== id) : current.length < state.max ? [...current, id] : current));
  const assistants = (state.rerun?.engines.length ? state.rerun.engines : ENGINES.filter((engine) => engine.live).map((engine) => engine.key))
    .map((key) => (ENGINES.some((engine) => engine.key === key) ? tEngines(key as EngineKey) : key))
    .join(", ");

  if (!state.canStart) {
    const plan = state.reason === "plan";
    return (
      <Modal
        open
        onOpenChange={(next) => !next && onClose()}
        closeButton
        title={plan ? t("planTitle") : t("title")}
        description={plan ? t("planText", { max: state.max }) : state.reason === "used_today" && state.nextAt ? t("usedToday", { date: formatWeekdayDate(state.nextAt, locale, timeZone) }) : t("unavailable")}
        footer={
          plan ? (
            <Link href={`/projects/${project.id}/settings/plan`} className={buttonVariants()} onClick={onClose}>
              {t("plans")}
            </Link>
          ) : (
            <Button variant="outline" onClick={onClose}>
              {t("close")}
            </Button>
          )
        }
      />
    );
  }

  return (
    <Modal
      open
      onOpenChange={(next) => !next && onClose()}
      closeButton
      title={t("title")}
      description={t("description", { max: state.max, engines: assistants })}
      footer={
        <>
          {failed && <p className="mr-auto text-sm text-destructive">{t(failed === "rerun_used_today" || failed === "rerun_plan" ? `errors.${failed}` : "errors.generic")}</p>}
          <Button variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button onClick={() => start.mutate()} disabled={chosen.length === 0 || start.isPending}>
            {start.isPending && <Spinner aria-hidden className="animate-spin" data-icon="inline-start" />}
            {t("start", { count: chosen.length })}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium" aria-live="polite">
          {t("chosen", { count: chosen.length, max: state.max })}
        </p>
        {prompts.isPending ? (
          <div className="skeleton h-40 rounded-lg" />
        ) : (
          <ul className="flex max-h-[46svh] flex-col divide-y overflow-y-auto rounded-lg border">
            {tracked.map((prompt) => {
              const on = chosen.includes(prompt.id);
              const full = !on && chosen.length >= state.max;
              return (
                <li key={prompt.id}>
                  <label className={cn("flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm", full && "cursor-not-allowed opacity-50")}>
                    <input type="checkbox" checked={on} disabled={full} onChange={() => toggle(prompt.id)} className="mt-0.5 size-4 shrink-0 accent-foreground" />
                    <span className="min-w-0 flex-1 text-pretty">{prompt.text}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground uppercase">{prompt.language}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}

const MINUTE = 60_000;
const subscribeMinutes = (tick: () => void) => {
  const timer = setInterval(tick, MINUTE);
  return () => clearInterval(timer);
};
const currentMinute = () => Math.floor(Date.now() / MINUTE);

/**
 * The time left until the next check, to the minute (the user, 2 Dec 2026: "instead of Checked once there must be time
 * left for the next run"). Counted in the browser only: the server's render and the first one in the browser show the
 * date, so the two never differ.
 */
function NextCheckIn({ at }: { at: string }) {
  const t = useTranslations("Rerun");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? TIME_ZONE;
  const minute = useSyncExternalStore(subscribeMinutes, currentMinute, () => null);
  if (minute === null) return <>{t("nextCheck", { date: formatWeekdayDate(at, locale, timeZone) })}</>;
  const left = Math.ceil((Date.parse(at) - minute * MINUTE) / MINUTE);
  if (left <= 0) return <>{t("nextNow")}</>;
  const days = Math.floor(left / 1440);
  const hours = Math.floor((left % 1440) / 60);
  const minutes = left % 60;
  return <>{days > 0 ? t("nextInDays", { days, hours }) : hours > 0 ? t("nextInHours", { hours, minutes }) : t("nextInMinutes", { minutes })}</>;
}

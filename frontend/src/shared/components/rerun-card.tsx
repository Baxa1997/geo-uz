"use client";

import { ArrowClockwiseIcon as Rerun } from "@phosphor-icons/react/dist/ssr/ArrowClockwise";
import { CircleNotchIcon as Spinner } from "@phosphor-icons/react/dist/ssr/CircleNotch";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { TIME_ZONE } from "@/shared/constants";
import { formatLongDate } from "@/shared/helpers/dates";
import { useRerun } from "@/shared/hooks/use-rerun";

/**
 * The newest rerun on the Overview, when it is newer than the check the page counts (`since`): its questions in the
 * last full check and in the rerun, each "named / answers", so a fix's effect shows on the same questions. The page's
 * numbers stay the full check's, and the card says so. While the rerun is asked, how far it has come; when it ends,
 * the page is read again, so the questions' own pages have its answers.
 */
export function RerunCard({ projectId, since }: { projectId: string; since: string }) {
  const t = useTranslations("Rerun");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? TIME_ZONE;
  const router = useRouter();
  const { data } = useRerun(projectId);
  const rerun = data?.rerun;
  const running = rerun?.status === "running" || rerun?.status === "analyzing";
  const wasRunning = useRef(running);
  useEffect(() => {
    if (wasRunning.current && !running) router.refresh();
    wasRunning.current = running;
  }, [running, router]);

  if (!rerun || rerun.status === "failed" || (!running && rerun.collectedAt <= since)) return null;
  const sum = (side: "now" | "before") =>
    rerun.questions.reduce((total, question) => ({ named: total.named + (question[side]?.named ?? 0), answers: total.answers + (question[side]?.answers ?? 0) }), { named: 0, answers: 0 });
  const now = sum("now");
  const before = sum("before");

  return (
    <section aria-labelledby="rerun-title" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="rerun-title" className="flex items-center gap-2 font-semibold">
          {running ? <Spinner aria-hidden className="size-4 animate-spin" /> : <Rerun aria-hidden className="size-4" />}
          {running ? t("card.running", { answered: rerun.answered, total: rerun.total }) : t("card.title", { date: formatLongDate(rerun.collectedAt, locale, timeZone) })}
        </h2>
        <p className="text-sm text-muted-foreground">{t("card.hint")}</p>
      </div>
      {!running && (
        <p className="text-sm text-pretty">
          {t("card.sentence", { named: now.named, answers: now.answers, beforeNamed: before.named, beforeAnswers: before.answers, count: rerun.questions.length })}
        </p>
      )}
      <div className="@container overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-normal">{t("card.question")}</th>
              <th scope="col" className="w-24 py-2 pr-3 text-right font-normal">{t("card.before")}</th>
              <th scope="col" className="w-24 py-2 text-right font-normal">{t("card.now")}</th>
            </tr>
          </thead>
          <tbody>
            {rerun.questions.map((question) => (
              <tr key={question.promptId} className="border-b last:border-0">
                <td className="py-2 pr-3">
                  <Link href={`/projects/${projectId}/prompts/${question.promptId}`} className="text-pretty hover:underline">
                    {question.text}
                  </Link>
                </td>
                <td className="py-2 pr-3 text-right font-mono tabular-nums text-muted-foreground">{question.before ? `${question.before.named} / ${question.before.answers}` : "—"}</td>
                <td className="py-2 text-right font-mono tabular-nums">{question.now ? `${question.now.named} / ${question.now.answers}` : "…"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

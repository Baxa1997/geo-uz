import { useTranslations } from "next-intl";
import { REPORT_AREAS } from "@/shared/helpers/areas";
import { cn } from "@/shared/helpers/utils";
import type { ReportArea, WaveMetrics } from "@/shared/types/api";
import { useCountWords } from "@/shared/hooks/use-count-words";
import { TONE_TEXT, VERSUS_TEXT, VersusTag, versusOf, yourCountClass, type Versus } from "./versus";

/**
 * Where the client stands, as a status report opens since the 0–100 score went (report spec rule 1, Phase 0
 * item 0.2; the user's decision of 21 Nov 2026: counts, no status): the buyers' answers that name it out of
 * all of them, large, with the "small sample" badge under 20 answers; beside it the five areas, each with its
 * own count and the sentence behind it. The same in the report's summary and at the top of Hisobotlar. Since 2 Dec 2026
 * (the user: "numbers are not colored and not visible") the client's counts are in its color and each area says, in
 * green or red, how it compares with the strongest competitor on the same count: a comparison, never a grade.
 */
export function HeadlineSummary({ metrics, findings, className }: { metrics: WaveMetrics; findings: Record<ReportArea, string>; className?: string }) {
  const t = useTranslations("Report.headline");
  const areas = useTranslations("Report.areas");
  const words = useCountWords();
  const seen = metrics.visibility;
  const client = metrics.brands.rows.find((row) => row.own);
  const { rows, rivals_top: top } = metrics.brands;
  const rivalNames = (ids: string[]) => words.names(ids.flatMap((id) => rows.filter((row) => row.id === id).map((row) => row.name)));

  // Each counted area against the strongest competitor on the same count (the data object's `rivals_top`)
  const compared: Partial<Record<ReportArea, { versus: Versus; rival: string; count: string }>> = {
    visibility: { versus: versusOf(seen.named, top.named.value), rival: rivalNames(top.named.ids), count: words.fraction(top.named.value, seen.answers) },
    competition: { versus: versusOf(seen.named, top.named.value), rival: rivalNames(top.named.ids), count: words.fraction(top.named.value, seen.answers) },
    coverage: { versus: versusOf(seen.prompts_named, top.prompts_named.value), rival: rivalNames(top.prompts_named.ids), count: words.fraction(top.prompts_named.value, seen.prompts) },
    ...(seen.cited_answers > 0 ? { sources: { versus: versusOf(seen.client_cited, top.cited.value), rival: rivalNames(top.cited.ids), count: words.fraction(top.cited.value, seen.cited_answers) } } : {}),
  };
  const headline = versusOf(seen.named, top.named.value);
  const valueClass = (area: ReportArea) => {
    if (area === "accuracy") return client?.tone.summary ? TONE_TEXT[client.tone.summary] : "text-muted-foreground";
    const against = compared[area];
    return against ? VERSUS_TEXT[against.versus] : "text-muted-foreground";
  };

  // Each area's own count, in the words its sentence uses
  const value: Record<ReportArea, string> = {
    visibility: words.fraction(seen.named, seen.answers),
    competition: client ? words.rank(client) : words.na,
    coverage: words.fraction(seen.prompts_named, seen.prompts),
    sources: seen.cited_answers > 0 ? words.fraction(seen.client_cited, seen.cited_answers) : words.na,
    accuracy: client ? words.tone(client) : words.na,
  };

  return (
    // On paper it stays in one piece: the count and its badge are never cut from the areas beside them
    <div data-tour="condition" className={cn("@container print:break-inside-avoid", className)}>
      <div className="grid gap-x-8 gap-y-5 @2xl:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-1.5 @2xl:border-r @2xl:pr-8">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t("label")}</p>
          <p className={cn("text-5xl leading-none font-semibold tracking-tight tabular-nums", yourCountClass(seen.named, headline))}>
            <span data-metric="headline">{words.fraction(seen.named, seen.answers)}</span>
          </p>
          <p className="text-sm text-pretty text-muted-foreground">{t("of", { answers: seen.answers })}</p>
          <VersusTag versus={headline} rival={rivalNames(top.named.ids)} count={words.fraction(top.named.value, seen.answers)} />
          {seen.small_sample && (
            <p className="mt-1 flex flex-col gap-1">
              <span className="w-fit rounded-[3px] bg-progress/10 px-2 py-0.5 text-xs font-semibold ring-1 ring-progress/40">{t("smallSample")}</span>
              <span className="text-xs text-pretty text-muted-foreground">{t("smallSampleNote", { minimum: seen.small_sample_below })}</span>
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          <p className="border-b pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t("byArea")}</p>
          <ul className="divide-y">
            {REPORT_AREAS.map((area) => (
              <li key={area} className="flex flex-col gap-1 py-2.5 print:break-inside-avoid">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <span className="text-[0.9375rem] font-semibold">{areas(area)}</span>
                  <span className={cn("text-lg leading-tight font-bold tabular-nums", valueClass(area))} {...(area === "accuracy" ? { "data-metric": "accuracy.tone" } : {})}>
                    {value[area]}
                  </span>
                </p>
                <p className="text-sm text-pretty text-muted-foreground">{findings[area]}</p>
                {/* Competition is the same comparison as visibility: its color says it, without the tag again */}
                {area !== "competition" && compared[area] && <VersusTag {...compared[area]} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

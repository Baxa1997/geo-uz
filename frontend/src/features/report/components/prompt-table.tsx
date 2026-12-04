"use client";

import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FilterChips } from "@/shared/components/filter-chips";
import { answersNaming, namedBrands } from "@/shared/helpers/scores";
import { cn } from "@/shared/helpers/utils";
import { PROMPT_LANGUAGES } from "@/shared/constants";
import type { Brand, PromptLanguage, PromptResult, Tone } from "@/shared/types/api";
import { AnswersMayDiffer } from "@/shared/components/answers/answers-may-differ";
import { AnswerViewer } from "@/shared/components/scores/answer-viewer";
import { NamedBrandChips } from "@/shared/components/scores/named-brand-chips";
import { ToneIcon } from "@/shared/components/scores/tone-icon";
import { sectionNumber } from "../constants";

type Filter = "all" | "missing" | PromptLanguage;

const TONES: Tone[] = ["positive", "neutral", "negative"];

/**
 * The report's appendix: every question with how many of its answers name the client, who was named and in
 * what tone; a row opens to read the answers. The filters and the opening are for the screen. On paper nothing
 * can be opened: a line says that every answer is printed in full, word for word, in the evidence section
 * (Phase 0 item 0.5; until then each printed here by its beginning, the user's request of 16 Nov 2026).
 */
export function PromptTable({ results, brands, youId, collectedAt }: { results: PromptResult[]; brands: Brand[]; youId: string; collectedAt: string }) {
  const t = useTranslations("Prompts");
  const paper = useTranslations("Report.appendix");
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const matches = (id: Filter) => (result: PromptResult) => (id === "all" ? true : id === "missing" ? answersNaming(result, youId) === 0 : result.prompt.language === id);
  // A chip per language the questions are in; one language alone needs none
  const spoken = PROMPT_LANGUAGES.filter((language) => results.some((result) => result.prompt.language === language));
  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: t("all") },
    { id: "missing", label: t("missing") },
    ...(spoken.length > 1 ? spoken.map((language) => ({ id: language, label: language.toUpperCase() })) : []),
  ];
  const visible = results.filter(matches(filter));

  return (
    <div className="flex flex-col gap-3">
      <AnswersMayDiffer collectedAt={collectedAt} paper />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="print:hidden">
          <FilterChips
            label={t("filterLabel")}
            value={filter}
            onChange={setFilter}
            options={filters.map(({ id, label }) => ({ id, label, count: results.filter(matches(id)).length }))}
          />
        </div>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{t("toneLegend")}:</span>
          {TONES.map((tone) => (
            <ToneLegendItem key={tone} tone={tone} />
          ))}
        </p>
      </div>

      <p className="hidden text-xs text-pretty text-muted-foreground print:block">{paper("printNote", { section: sectionNumber("evidence") })}</p>

      <ul className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          {visible.map((result) => {
            const open = openId === result.prompt.id;
            const panelId = `answers-${result.prompt.id}`;
            const youCount = answersNaming(result, youId);
            const named = namedBrands(result, brands, youId);
            return (
              <li key={result.prompt.id}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : result.prompt.id)}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 print:break-inside-avoid print:break-after-avoid"
                >
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                      youCount > 0 ? "bg-you-soft text-you ring-1 ring-you/40" : named.length > 0 ? "bg-worse/10 text-worse ring-1 ring-worse/30" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {youCount}/{result.answers.length}
                    <span className="sr-only">
                      {" "}
                      {t("youNamed", { count: youCount, total: result.answers.length })}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="text-sm font-medium text-pretty">
                      <span className="mr-1.5 align-[1px] text-[0.65rem] font-semibold text-muted-foreground uppercase">
                        {result.prompt.language}
                      </span>
                      {result.prompt.text}
                    </span>
                    {named.length === 0 ? (
                      <span className="text-xs text-muted-foreground">{t("nobody")}</span>
                    ) : (
                      <NamedBrandChips named={named} youId={youId} />
                    )}
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform print:hidden", open && "rotate-180")}
                  />
                </button>
                {open && (
                  <div id={panelId} className="px-4 pb-4 print:hidden">
                    <AnswerViewer result={result} brands={brands} youId={youId} />
                  </div>
                )}
              </li>
            );
          })}
      </ul>
    </div>
  );
}

function ToneLegendItem({ tone }: { tone: Tone }) {
  const t = useTranslations("Tone");
  return (
    <span className="inline-flex items-center gap-1">
      <ToneIcon tone={tone} />
      <span aria-hidden>{t(tone)}</span>
    </span>
  );
}

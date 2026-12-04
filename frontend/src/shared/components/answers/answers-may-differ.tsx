import { ChatsCircleIcon as Chats } from "@phosphor-icons/react/dist/ssr/ChatsCircle";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { TIME_ZONE } from "@/shared/constants";
import { formatLongDate } from "@/shared/helpers/dates";
import { cn } from "@/shared/helpers/utils";

/**
 * Why the owner's own ChatGPT or Gemini may name other businesses than the answers we show (the user, 2 Dec 2026:
 * the report counted their brand in "2/2" answers to a question, and their ChatGPT app didn't name it; both answers
 * did, word for word). Said where the answers are counted and read: the report's every-question section, the Answers
 * page, the first check's answers. `paper` draws it in the report's square look and keeps it whole on a printed page.
 */
export function AnswersMayDiffer({ collectedAt, paper = false, className }: { collectedAt: string; paper?: boolean; className?: string }) {
  const t = useTranslations("AnswersMayDiffer");
  const locale = useLocale();
  const timeZone = useTimeZone() ?? TIME_ZONE;
  return (
    <aside
      data-note="answers-may-differ"
      className={cn(
        "flex items-start gap-2.5 text-sm print:break-inside-avoid",
        paper ? "rounded-[3px] border border-foreground/20 border-l-[3px] border-l-brand bg-muted/40 px-3.5 py-2.5" : "rounded-lg border bg-muted/40 px-3.5 py-3",
        className,
      )}
    >
      <Chats aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
      <p className="flex flex-col gap-0.5 text-pretty">
        <span className="font-semibold">{t("title")}</span>
        <span className="text-muted-foreground">{t("text", { date: formatLongDate(collectedAt, locale, timeZone) })}</span>
      </p>
    </aside>
  );
}

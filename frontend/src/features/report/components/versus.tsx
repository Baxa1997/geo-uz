import { ArrowDownIcon as Down } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { ArrowUpIcon as Up } from "@phosphor-icons/react/dist/ssr/ArrowUp";
import { EqualsIcon as Level } from "@phosphor-icons/react/dist/ssr/Equals";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/helpers/utils";
import type { ToneSummary } from "@/shared/types/api";

/** The client's count beside the strongest competitor's on the same count: a comparison, not a grade. */
export type Versus = "ahead" | "level" | "behind" | "none";

export function versusOf(you: number, rival: number): Versus {
  if (you === 0 && rival === 0) return "none";
  return you > rival ? "ahead" : you < rival ? "behind" : "level";
}

/**
 * The colors of the report's numbers (the user, 2 Dec 2026: "some facts and numbers are not colored and not visible";
 * asked, they chose "yours in the brand color, better or worse in green or red"): the client's own count in its chart
 * color, turning red at 0 when a competitor is named, and the comparison with the strongest competitor in green or red.
 */
export const VERSUS_TEXT: Record<Versus, string> = {
  ahead: "text-better",
  level: "text-foreground",
  behind: "text-worse",
  none: "text-muted-foreground",
};

export const yourCountClass = (you: number, versus: Versus) => (you === 0 && versus === "behind" ? "text-worse" : "text-you");

export const TONE_TEXT: Record<ToneSummary, string> = {
  positive: "text-better",
  neutral: "text-foreground",
  mixed: "text-progress",
  negative: "text-worse",
};

/** "Rival ahead · 4/10" in red, "Level with Rival", "You lead · Rival 2/10" in green; nothing when nobody is counted. */
export function VersusTag({ versus, rival, count, className }: { versus: Versus; rival: string; count: string; className?: string }) {
  const t = useTranslations("Report.versus");
  if (versus === "none" || !rival) return null;
  const Icon = versus === "ahead" ? Up : versus === "behind" ? Down : Level;
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-xs font-semibold ring-1 ring-inset print:text-[10px]",
        versus === "ahead" && "bg-better/10 text-better ring-better/30",
        versus === "behind" && "bg-worse/10 text-worse ring-worse/30",
        versus === "level" && "bg-muted text-foreground ring-border",
        className,
      )}
    >
      <Icon aria-hidden className="size-3 shrink-0" />
      {t(versus, { rival, count })}
    </span>
  );
}

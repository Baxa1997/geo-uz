"use client";

import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/dist/ssr/BookOpen";
import { useMessages, useTranslations, type Messages } from "next-intl";
import { useState } from "react";
import { Hint } from "@/shared/components/hint";
import { Tour, type TourStep } from "@/shared/components/tour";
import { Button } from "@/shared/components/ui/button";

export type TourId = keyof Messages["Tours"];

/**
 * A page's guided tour and the button in the page's top bar that starts it. The steps are the page's
 * entries in messages/Tours, in their order; each points at the element marked `data-tour` with its key
 * (a step whose element isn't on the page is passed over). It opens only from its button (the user, 2 Dec 2026: "make
 * the Touring not show the user, just leave the touring book at the top"; from 10 Oct to 2 Dec it started by itself on
 * a page's first visit).
 */
export function PageTour({ id }: { id: TourId }) {
  const t = useTranslations("Tour");
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const steps: TourStep[] = Object.entries(messages.Tours[id]).map(([key, step]) => ({
    target: `[data-tour="${key}"]`,
    title: step.title,
    text: step.text,
  }));

  return (
    <>
      <Hint text={t("hint")} described={false}>
        {() => (
          <Button variant="outline" size="icon" aria-label={t("guide")} onClick={() => setOpen(true)} className="bg-background">
            <BookOpen aria-hidden />
          </Button>
        )}
      </Hint>
      <Tour steps={steps} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

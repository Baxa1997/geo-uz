import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { Page } from "@/shared/components/page";
import { WebsiteAudit } from "@/shared/components/website-audit";
import { setPageLocale } from "@/i18n/page-locale";
import { api } from "@/shared/api/client";
import { orNotFound } from "@/shared/api/errors";

type Props = PageProps<"/[locale]/projects/[id]/website">;

const getProject = cache((id: string) => orNotFound(api.getProject(id)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: segment, id } = await params;
  const locale = setPageLocale(segment);
  const [project, t] = await Promise.all([getProject(id), getTranslations({ locale, namespace: "Website" })]);
  return { title: `${t("title")} — ${project.brand.name}` };
}

/**
 * Your website (the user, 2 Dec 2026, point 9 of their list): the client's website as AI's crawlers read it, what AI
 * looks for in the field and whether the site says it, the pages AI reads, and what to change first. The same block as
 * the report's section, in the app's look; it reads the latest full check over every question, so the page has no
 * filters and no assistant switcher.
 */
export default async function WebsitePage({ params }: Props) {
  const { locale: segment, id } = await params;
  const locale = setPageLocale(segment);
  const [report, t] = await Promise.all([orNotFound(api.getReport(id, "week", {})), getTranslations({ locale, namespace: "Website" })]);
  return (
    <Page title={t("title")} tour="website">
      <div className="flex max-w-5xl flex-col gap-5">
        <p className="text-sm text-pretty text-muted-foreground">{t("lead")}</p>
        <WebsiteAudit report={report} look="app" />
      </div>
    </Page>
  );
}

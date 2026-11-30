"use client";

import { useLocale } from "next-intl";
import { api, FIRST_RUN_LIVE } from "@/shared/api/client";
import { hardNavigate } from "@/shared/helpers/hard-navigate";
import { afterLoginPath } from "../helpers/login-target";
import type { LoginTarget } from "../types";

/**
 * After the session cookie is set: the first run on first login, otherwise the page the user came for. A full page
 * load, not the router (30 Nov 2026: the projects list showed empty or wrong right after login): whatever the
 * browser kept from before the login, pages or data, can't show in this account.
 */
export function useFinishLogin(target: LoginTarget) {
  const locale = useLocale();

  return async () => {
    // The code was right and the session is set: if the projects can't be read now, the dashboard asks again
    const projects = await api.getProjects().catch(() => null);
    if (!projects) return hardNavigate(target.next ?? "/dashboard", locale);
    // With the backend's first run live, an account that has never run one starts there: its website first
    // and one that ran it but never finished the setup goes on from that run's statistics
    if (FIRST_RUN_LIVE && !target.next && projects.length === 0) {
      const [latest] = await api.getFirstRuns().catch(() => []);
      return hardNavigate(latest ? { pathname: "/onboarding/first-run", query: { run: latest.id } } : "/onboarding/first-run", locale);
    }
    // With the first run live there is no other way to a first project: the old wizard's own first steps
    // read sample data
    // (a website given on the landing page comes along in `next`)
    const firstRun = target.next?.startsWith("/onboarding/first-run") ? target.next : "/onboarding/first-run";
    hardNavigate(FIRST_RUN_LIVE && projects.length === 0 ? firstRun : afterLoginPath(projects.length > 0, target), locale);
  };
}

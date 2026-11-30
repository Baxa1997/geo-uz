import { getPathname } from "@/i18n/navigation";

type Href = Parameters<typeof getPathname>[0]["href"];
type Locale = Parameters<typeof getPathname>[0]["locale"];

/**
 * A full page load, for the moment the account changes (after a login, after logging out): nothing the browser
 * kept for the account before (pages the router holds, cached data) can show in the new one. The user, 30 Nov 2026:
 * right after login the projects list was empty or wrong.
 */
export function hardNavigate(href: Href, locale: Locale) {
  window.location.replace(getPathname({ href, locale }));
}

import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/shared/constants";

/** The pages a search engine should find, by their path after the language: the home page, the Terms, the Privacy policy. */
const PUBLIC_PAGES = ["", "/terms", "/privacy"] as const;

const addressOf = (locale: string, path: string) => `${SITE_URL}/${locale}${path}`;

/**
 * /sitemap.xml (29 Nov 2026): every public page in each language, each naming its versions in the other languages
 * (hreflang) and English as the one for any other language (`x-default`, the site's default). Add a page here when
 * a new public page is made; the pages behind the login and the links sent to one business never come here.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap((path) => {
    const languages = Object.fromEntries([
      ...routing.locales.map((locale) => [locale, addressOf(locale, path)]),
      ["x-default", addressOf(routing.defaultLocale, path)],
    ]);
    return routing.locales.map((locale) => ({ url: addressOf(locale, path), alternates: { languages } }));
  });
}

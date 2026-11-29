import type { MetadataRoute } from "next";
import { SITE_URL } from "@/shared/constants";

/**
 * /robots.txt (29 Nov 2026, the site public at its own domain): search engines may read every public page and are
 * kept off the backend's calls and the parts behind the login, which only send a visitor to the login page.
 *
 * Not listed here, on purpose: a report's, a snapshot's and a pilot's link, and the admin login. Each says `noindex`
 * itself (`robots` in its metadata), for two reasons: anyone can read this file, so a path in it is a path announced,
 * and X's crawler obeys it, so a report listed here would lose its card when its link is shared.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/*/dashboard", "/*/onboarding", "/*/settings"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

"use client";

import { SignOutIcon as LogOut } from "@phosphor-icons/react/dist/ssr/SignOut";
import { useTranslations } from "next-intl";
import { PendingOverlay } from "@/shared/components/pending-overlay";
import { Button } from "@/shared/components/ui/button";
import { useLogout } from "@/shared/hooks/use-logout";

export function LogoutButton() {
  const t = useTranslations("Common");
  const logout = useLogout();

  return (
    <>
      <Button variant="ghost" onClick={() => logout.mutate()} disabled={logout.isPending || logout.isSuccess}>
        <LogOut aria-hidden data-icon="inline-start" />
        {t("logout")}
      </Button>
      <LoggingOut shown={logout.isPending || logout.isSuccess} />
    </>
  );
}

/**
 * "Logging out…" in the middle of the screen from the click until the login page has loaded (the user, 2 Dec 2026:
 * "Logout does not show the loading, it just freeze the website"). Logging out waits for the backend, then loads the
 * login page whole (`hardNavigate`), a second or two in which the page didn't change.
 */
export function LoggingOut({ shown }: { shown: boolean }) {
  const t = useTranslations("Common");
  return shown ? <PendingOverlay label={t("loggingOut")} /> : null;
}

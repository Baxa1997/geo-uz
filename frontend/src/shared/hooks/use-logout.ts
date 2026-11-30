"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { api } from "@/shared/api/client";
import { hardNavigate } from "@/shared/helpers/hard-navigate";

export function useLogout() {
  const locale = useLocale();
  return useMutation({
    mutationFn: () => api.logout(),
    // A full page load: the next account must not see this one's pages or cached projects
    onSuccess: () => hardNavigate("/login", locale),
  });
}

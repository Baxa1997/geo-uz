"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";

/** While a rerun is asked, how often its state is read again. */
const RUNNING_POLL_MS = 5000;

/** The project's newest rerun and whether one can start (`RerunState`), read again every few seconds while one runs. */
export function useRerun(projectId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.rerun(projectId ?? ""),
    queryFn: () => api.getLatestRerun(projectId ?? ""),
    enabled: Boolean(projectId),
    refetchInterval: (query) => {
      const status = query.state.data?.rerun?.status;
      return status === "running" || status === "analyzing" ? RUNNING_POLL_MS : false;
    },
  });
}

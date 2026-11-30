"use client";

import { createContext, useContext } from "react";
import type { Project } from "@/shared/types/api";

const CurrentProject = createContext<Project | null>(null);

/** The project the workspace has open (from the address), for parts every page shows: its next check, its rerun. */
export const CurrentProjectProvider = CurrentProject.Provider;

/** The open project, or null outside one (the projects list, the account's settings, anything outside the workspace). */
export function useCurrentProject(): Project | null {
  return useContext(CurrentProject);
}

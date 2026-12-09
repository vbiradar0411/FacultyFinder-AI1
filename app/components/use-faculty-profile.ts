"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { localFacultyAvailabilityService } from "../services/faculty-availability";
import type { FacultyProfile } from "../services/faculty-search";

export function useFacultyProfile(initialProfile: FacultyProfile) {
  const subscribe = useCallback(
    (listener: () => void) => localFacultyAvailabilityService.subscribe(initialProfile.id, listener),
    [initialProfile.id],
  );
  const getSnapshot = useCallback(
    () => localFacultyAvailabilityService.getSnapshot(initialProfile.id),
    [initialProfile.id],
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => null);

  return useMemo(
    () => localFacultyAvailabilityService.applyUpdate(initialProfile, snapshot),
    [initialProfile, snapshot],
  );
}

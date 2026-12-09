import type { FacultyAvailability, FacultyProfile } from "./faculty-search";

export interface AvailabilityUpdate {
  availability: FacultyAvailability;
  detail: string;
  updatedAt: string;
}

export interface FacultyAvailabilityService {
  subscribe(facultyId: string, listener: () => void): () => void;
  getSnapshot(facultyId: string): string | null;
  getServerSnapshot(): null;
  applyUpdate(profile: FacultyProfile, snapshot: string | null): FacultyProfile;
  update(facultyId: string, availability: FacultyAvailability): Promise<AvailabilityUpdate>;
}

const storagePrefix = "facultyfinder:availability:";
const updateEventName = "facultyfinder:availability-update";

function isAvailability(value: unknown): value is FacultyAvailability {
  return value === "available" || value === "busy" || value === "not_available" || value === "unknown";
}

export function getAvailabilityLabel(availability: FacultyAvailability) {
  switch (availability) {
    case "available":
      return "Available";
    case "busy":
      return "Busy";
    case "not_available":
      return "Not Available";
    case "unknown":
      return "Unknown";
  }
}

function getAvailabilityDetail(availability: FacultyAvailability) {
  switch (availability) {
    case "available":
      return "Open to new student research conversations";
    case "busy":
      return "Currently at capacity, with limited openings";
    case "not_available":
      return "Not taking on new students at this time";
    case "unknown":
      return "No current availability update";
  }
}

function parseUpdate(snapshot: string): AvailabilityUpdate {
  let value: unknown;
  try {
    value = JSON.parse(snapshot);
  } catch {
    throw new Error("Saved availability data is invalid. Update the status again to replace it.");
  }

  if (typeof value !== "object" || value === null
    || !("availability" in value) || !isAvailability(value.availability)
    || !("updatedAt" in value) || typeof value.updatedAt !== "string") {
    throw new Error("Saved availability data is invalid. Update the status again to replace it.");
  }

  return {
    availability: value.availability,
    updatedAt: value.updatedAt,
    detail: getAvailabilityDetail(value.availability),
  };
}

export const localFacultyAvailabilityService: FacultyAvailabilityService = {
  subscribe(facultyId, listener) {
    if (typeof window === "undefined") return () => {};
    const key = `${storagePrefix}${facultyId}`;
    const handleStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    const handleLocalUpdate = (event: Event) => {
      const { facultyId: updatedId } = (event as CustomEvent<{ facultyId: string }>).detail;
      if (updatedId === facultyId) listener();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(updateEventName, handleLocalUpdate);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(updateEventName, handleLocalUpdate);
    };
  },

  getSnapshot(facultyId) {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(`${storagePrefix}${facultyId}`);
  },

  getServerSnapshot() {
    return null;
  },

  applyUpdate(profile, snapshot) {
    if (!snapshot) return profile;
    const update = parseUpdate(snapshot);
    return {
      ...profile,
      availability: update.availability,
      availabilityDetail: update.detail,
      availabilityUpdatedAt: update.updatedAt,
      availabilitySource: "Faculty self-report · saved in this browser",
      lastUpdatedAt: update.updatedAt,
      informationSource: "Faculty self-report · saved in this browser",
    };
  },

  async update(facultyId, availability) {
    if (typeof window === "undefined") {
      throw new Error("Availability can only be updated in the browser.");
    }

    const update: AvailabilityUpdate = {
      availability,
      detail: getAvailabilityDetail(availability),
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(`${storagePrefix}${facultyId}`, JSON.stringify(update));
    window.dispatchEvent(new CustomEvent(updateEventName, { detail: { facultyId } }));
    return update;
  },
};

export function formatUpdatedAt(value: string | null) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

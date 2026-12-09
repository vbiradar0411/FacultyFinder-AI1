export type FacultyAvailability = "available" | "busy" | "not_available" | "unknown";
export type FacultyVerification = "verified" | "review";

export interface FacultyProfile {
  id: string;
  name: string;
  title: string;
  department: string;
  school: string;
  expertise: string[];
  researchSummary: string;
  availability: FacultyAvailability;
  availabilityDetail: string;
  availabilityUpdatedAt: string | null;
  availabilitySource: string;
  lastUpdatedAt: string;
  informationSource: string;
  verification: FacultyVerification;
  verificationDetail: string;
}

export interface FacultyMatch extends FacultyProfile {
  matchScore: number;
  matchingExplanation: string;
}

export interface FacultyAlternativeGroup {
  id: string;
  title: string;
  description: string;
  faculty: FacultyMatch[];
}

export interface FacultySearchResponse {
  query: string;
  recommendations: FacultyMatch[];
  alternatives: FacultyAlternativeGroup[];
}

export interface FacultySearchService {
  search(query: string, signal?: AbortSignal): Promise<FacultySearchResponse>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isFacultyMatch(value: unknown): value is FacultyMatch {
  if (!isRecord(value)) return false;
  return typeof value.id === "string"
    && typeof value.name === "string"
    && typeof value.title === "string"
    && typeof value.department === "string"
    && typeof value.school === "string"
    && isStringArray(value.expertise)
    && typeof value.researchSummary === "string"
    && typeof value.matchScore === "number"
    && typeof value.matchingExplanation === "string"
    && (value.availability === "available" || value.availability === "busy" || value.availability === "not_available" || value.availability === "unknown")
    && typeof value.availabilityDetail === "string"
    && (typeof value.availabilityUpdatedAt === "string" || value.availabilityUpdatedAt === null)
    && typeof value.availabilitySource === "string"
    && typeof value.lastUpdatedAt === "string"
    && typeof value.informationSource === "string"
    && (value.verification === "verified" || value.verification === "review")
    && typeof value.verificationDetail === "string";
}

function isFacultySearchResponse(value: unknown): value is FacultySearchResponse {
  return isRecord(value)
    && typeof value.query === "string"
    && Array.isArray(value.recommendations)
    && value.recommendations.every(isFacultyMatch)
    && Array.isArray(value.alternatives)
    && value.alternatives.every((group) => isRecord(group)
      && typeof group.id === "string"
      && typeof group.title === "string"
      && typeof group.description === "string"
      && Array.isArray(group.faculty)
      && group.faculty.every(isFacultyMatch));
}

export function createFacultySearchService(fetcher: typeof fetch = fetch): FacultySearchService {
  return {
    async search(query, signal) {
      const response = await fetcher("/api/faculty/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal,
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Faculty search failed (${response.status}).`);
      }

      const payload: unknown = await response.json();
      if (!isFacultySearchResponse(payload)) {
        throw new Error("Faculty search returned an invalid response.");
      }

      return payload;
    },
  };
}

export const facultySearchService = createFacultySearchService();

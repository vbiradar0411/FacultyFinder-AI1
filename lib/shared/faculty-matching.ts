export type AdvisingAvailabilityStatus = "available" | "busy" | "not_available" | "unknown";

export interface FacultyQueryTerms {
  expertise: string[];
  subjects: string[];
  technologies: string[];
  skills: string[];
  researchInterests: string[];
  projectTopics: string[];
  department: string | null;
}

export interface MatchingWeights {
  expertise: number;
  subject: number;
  research: number;
  department: number;
}

export interface FacultyMatch {
  facultyId: string;
  score: number;
  breakdown: Record<keyof MatchingWeights, number>;
  matchedTerms: string[];
  matchedExpertise: string[];
  matchedSkills: string[];
  matchedTechnologies: string[];
  matchedSubjects: string[];
  relevantResearchInterests: string[];
  matchedDepartment: string | null;
  facultyDepartment: string;
  crossDepartmentMatch: boolean;
  availabilityStatus: AdvisingAvailabilityStatus;
  availabilityExpiresAt: string | null;
  availabilityExpired: boolean;
  explanation: string;
}

export interface FacultyMatchResponse {
  matches: FacultyMatch[];
  bestMatch: FacultyMatch | null;
  alternativeSuggestions: FacultyMatch[];
  extractedTerms: FacultyQueryTerms;
  extractionMethod: "gemini" | "keyword-fallback";
}

export type FacultyRelationshipDimension =
  | "expertise"
  | "subjects"
  | "skills"
  | "technologies"
  | "researchInterests";

export interface FacultyExpertiseNetworkNode {
  facultyId: string;
  department: string;
  expertise: string[];
  subjects: string[];
  skills: string[];
  technologies: string[];
  researchInterests: string[];
}

export interface FacultyExpertiseRelationship {
  facultyId: string;
  relatedFacultyId: string;
  sharedExpertise: string[];
  sharedSubjects: string[];
  sharedSkills: string[];
  sharedTechnologies: string[];
  sharedResearchInterests: string[];
  sharedDepartment: string | null;
  sharedDimensions: FacultyRelationshipDimension[];
  explanation: string;
}

export interface FacultyExpertiseNetwork {
  nodes: FacultyExpertiseNetworkNode[];
  relationships: FacultyExpertiseRelationship[];
}

export interface RelatedFaculty extends FacultyExpertiseNetworkNode {
  relationship: FacultyExpertiseRelationship;
}

import "server-only";
import type {
  AdvisingAvailabilityStatus,
  FacultyExpertiseNetwork,
  FacultyExpertiseRelationship,
  FacultyMatch,
  FacultyMatchResponse,
  FacultyQueryTerms,
  FacultyRelationshipDimension,
  MatchingWeights,
  RelatedFaculty,
} from "../shared/faculty-matching";

export type {
  AdvisingAvailabilityStatus,
  FacultyExpertiseNetwork,
  FacultyExpertiseNetworkNode,
  FacultyExpertiseRelationship,
  FacultyMatch,
  FacultyMatchResponse,
  FacultyQueryTerms,
  FacultyRelationshipDimension,
  MatchingWeights,
  RelatedFaculty,
} from "../shared/faculty-matching";

export interface FacultyProfile {
  id: string;
  expertise: string[];
  subjects?: string[];
  technologies?: string[];
  skills?: string[];
  researchInterests?: string[];
  department: string;
  advisingAvailability?: FacultyAdvisingAvailability | null;
  isVerified?: boolean;
}

export interface FacultyAdvisingAvailability {
  status: AdvisingAvailabilityStatus;
  expiresAt?: string | null;
  expired?: boolean;
}

export interface FacultyMatchRequest {
  problem: string;
  faculties: FacultyProfile[];
  studentDepartment?: string;
  limit?: number;
  weights?: MatchingWeights;
}

export const DEFAULT_MATCHING_WEIGHTS: Readonly<MatchingWeights> = {
  expertise: 40,
  subject: 25,
  research: 20,
  department: 15,
};

const EMPTY_TERMS: FacultyQueryTerms = {
  expertise: [],
  subjects: [],
  technologies: [],
  skills: [],
  researchInterests: [],
  projectTopics: [],
  department: null,
};

const TERM_ALIASES: Record<string, string> = {
  ai: "artificial intelligence",
  ml: "machine learning",
  nlp: "natural language processing",
  cv: "computer vision",
  ds: "data science",
  js: "javascript",
  ts: "typescript",
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "in",
  "of",
  "on",
  "the",
  "to",
  "with",
]);

type TermCategory = Exclude<keyof FacultyQueryTerms, "department">;
type ScoreCategory = keyof MatchingWeights;

interface CategoryScore {
  score: number;
  matchedTerms: string[];
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    const key = normalizeTerm(trimmed);
    if (trimmed && key && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }

  return result;
}

function normalizeTerm(value: string): string {
  const plain = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const aliased = plain
    .split(/\s+/)
    .flatMap((token) => (TERM_ALIASES[token] ?? token).split(/\s+/))
    .join(" ");

  return aliased
    .split(/\s+/)
    .map((token) => {
      if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
      if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) {
        return token.slice(0, -1);
      }
      return token;
    })
    .join(" ");
}

function exactSharedTerms(left: string[], right: string[]): string[] {
  const normalizedRight = new Set(unique(right).map(normalizeTerm));
  return unique(left).filter((term) => normalizedRight.has(normalizeTerm(term)));
}

function buildFacultyRelationship(
  faculty: FacultyProfile,
  relatedFaculty: FacultyProfile,
): FacultyExpertiseRelationship | null {
  const sharedExpertise = exactSharedTerms(faculty.expertise, relatedFaculty.expertise);
  const sharedSubjects = exactSharedTerms(faculty.subjects ?? [], relatedFaculty.subjects ?? []);
  const sharedSkills = exactSharedTerms(faculty.skills ?? [], relatedFaculty.skills ?? []);
  const sharedTechnologies = exactSharedTerms(
    faculty.technologies ?? [],
    relatedFaculty.technologies ?? [],
  );
  const sharedResearchInterests = exactSharedTerms(
    faculty.researchInterests ?? [],
    relatedFaculty.researchInterests ?? [],
  );
  const sharedDepartment =
    normalizeTerm(faculty.department) === normalizeTerm(relatedFaculty.department)
      ? faculty.department
      : null;
  const sharedDimensions: FacultyRelationshipDimension[] = [
    ...(sharedExpertise.length ? ["expertise" as const] : []),
    ...(sharedSubjects.length ? ["subjects" as const] : []),
    ...(sharedSkills.length ? ["skills" as const] : []),
    ...(sharedTechnologies.length ? ["technologies" as const] : []),
    ...(sharedResearchInterests.length ? ["researchInterests" as const] : []),
  ];

  // Department overlap is useful context, but alone is not evidence of shared expertise.
  if (sharedDimensions.length === 0) return null;

  const evidence = [
    sharedExpertise.length ? `expertise: ${sharedExpertise.join(", ")}` : null,
    sharedSubjects.length ? `subjects: ${sharedSubjects.join(", ")}` : null,
    sharedSkills.length ? `skills: ${sharedSkills.join(", ")}` : null,
    sharedTechnologies.length ? `technologies: ${sharedTechnologies.join(", ")}` : null,
    sharedResearchInterests.length
      ? `research interests: ${sharedResearchInterests.join(", ")}`
      : null,
    sharedDepartment ? `department: ${sharedDepartment}` : null,
  ].filter((item): item is string => item !== null);

  return {
    facultyId: faculty.id,
    relatedFacultyId: relatedFaculty.id,
    sharedExpertise,
    sharedSubjects,
    sharedSkills,
    sharedTechnologies,
    sharedResearchInterests,
    sharedDepartment,
    sharedDimensions,
    explanation: `Related through verified shared faculty data: ${evidence.join("; ")}.`,
  };
}

/** Builds an expertise network from explicitly verified faculty records only. */
export function buildFacultyExpertiseNetwork(
  faculties: FacultyProfile[],
): FacultyExpertiseNetwork {
  const verifiedFaculties = faculties.filter(
    (faculty) => faculty.isVerified === true && faculty.id.trim() && faculty.department.trim(),
  );
  const nodes = verifiedFaculties.map((faculty) => ({
    facultyId: faculty.id,
    department: faculty.department,
    expertise: unique(faculty.expertise),
    subjects: unique(faculty.subjects ?? []),
    skills: unique(faculty.skills ?? []),
    technologies: unique(faculty.technologies ?? []),
    researchInterests: unique(faculty.researchInterests ?? []),
  }));
  const relationships: FacultyExpertiseRelationship[] = [];

  for (let leftIndex = 0; leftIndex < verifiedFaculties.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < verifiedFaculties.length; rightIndex += 1) {
      const left = verifiedFaculties[leftIndex];
      const right = verifiedFaculties[rightIndex];
      if (left.id === right.id) continue;

      const relationship = buildFacultyRelationship(left, right);
      if (!relationship) continue;
      relationships.push(relationship);
      relationships.push({
        ...relationship,
        facultyId: right.id,
        relatedFacultyId: left.id,
      });
    }
  }

  relationships.sort(
    (left, right) =>
      right.sharedDimensions.length - left.sharedDimensions.length ||
      right.sharedExpertise.length + right.sharedSubjects.length + right.sharedSkills.length +
        right.sharedTechnologies.length + right.sharedResearchInterests.length -
        (left.sharedExpertise.length + left.sharedSubjects.length + left.sharedSkills.length +
          left.sharedTechnologies.length + left.sharedResearchInterests.length) ||
      left.facultyId.localeCompare(right.facultyId) ||
      left.relatedFacultyId.localeCompare(right.relatedFacultyId),
  );

  return { nodes, relationships };
}

/** Returns verified related faculty for a verified faculty ID, ranked by shared dimensions. */
export function findRelatedFaculty(
  facultyId: string,
  faculties: FacultyProfile[],
  limit?: number,
): RelatedFaculty[] {
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
    throw new RangeError("The result limit must be a positive integer.");
  }

  const network = buildFacultyExpertiseNetwork(faculties);
  const nodeById = new Map(network.nodes.map((node) => [node.facultyId, node]));
  const source = nodeById.get(facultyId);
  if (!source) return [];

  const related = network.relationships
    .filter((relationship) => relationship.facultyId === facultyId)
    .flatMap((relationship) => {
      const node = nodeById.get(relationship.relatedFacultyId);
      return node ? [{ ...node, relationship }] : [];
    });

  return limit === undefined ? related : related.slice(0, limit);
}

function tokenize(value: string): Set<string> {
  return new Set(
    normalizeTerm(value)
      .split(" ")
      .filter((token) => token.length > 1 && !STOP_WORDS.has(token)),
  );
}

function termSimilarity(queryTerm: string, facultyTerm: string): number {
  const query = normalizeTerm(queryTerm);
  const faculty = normalizeTerm(facultyTerm);
  if (!query || !faculty) return 0;
  if (query === faculty) return 1;

  const queryTokens = tokenize(query);
  const facultyTokens = tokenize(faculty);
  if (!queryTokens.size || !facultyTokens.size) return 0;

  const overlap = [...queryTokens].filter((token) => facultyTokens.has(token)).length;
  const similarity = overlap / Math.max(queryTokens.size, facultyTokens.size);
  return similarity >= 0.5 ? similarity : 0;
}

function categoryTerms(
  faculties: FacultyProfile[],
  category: TermCategory,
): string[] {
  return unique(
    faculties.flatMap((faculty) => {
      switch (category) {
        case "expertise":
          return faculty.expertise;
        case "subjects":
          return faculty.subjects ?? [];
        case "technologies":
          return faculty.technologies ?? [];
        case "skills":
          return faculty.skills ?? [];
        case "researchInterests":
          return faculty.researchInterests ?? [];
      }
    }),
  );
}

function containsTerm(text: string, term: string): boolean {
  const normalizedText = ` ${normalizeTerm(text)} `;
  const normalizedTerm = ` ${normalizeTerm(term)} `;
  return normalizedText.includes(normalizedTerm);
}

function extractKeywordTerms(
  problem: string,
  faculties: FacultyProfile[],
): FacultyQueryTerms {
  const extracted = { ...EMPTY_TERMS };

  for (const category of [
    "expertise",
    "subjects",
    "technologies",
    "skills",
    "researchInterests",
  ] as const) {
    extracted[category] = categoryTerms(faculties, category).filter((term) =>
      containsTerm(problem, term),
    );
  }

  extracted.department =
    unique(faculties.map((faculty) => faculty.department)).find((department) =>
      containsTerm(problem, department),
    ) ?? null;
  extracted.projectTopics = unique([
    ...extracted.researchInterests,
  ]);

  return extracted;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 20) return null;
  const result: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") return null;
    const term = item.trim();
    if (!term || term.length > 120) return null;
    result.push(term);
  }

  return unique(result);
}

function parseGeminiTerms(value: unknown): FacultyQueryTerms | null {
  if (!isRecord(value)) return null;
  const expertise = readStringArray(value.expertise);
  const subjects = readStringArray(value.subjects);
  const technologies = readStringArray(value.technologies);
  const skills = readStringArray(value.skills);
  const researchInterests = readStringArray(value.researchInterests);
  const projectTopics = readStringArray(value.projectTopics);
  const rawDepartment = value.department;

  if (
    !expertise ||
    !subjects ||
    !technologies ||
    !skills ||
    !researchInterests ||
    !projectTopics ||
    typeof rawDepartment !== "string" ||
    rawDepartment.trim().length > 120
  ) {
    return null;
  }

  return {
    expertise,
    subjects,
    technologies,
    skills,
    researchInterests,
    projectTopics,
    department: rawDepartment.trim() || null,
  };
}

function readGeminiText(payload: unknown): string | null {
  if (!isRecord(payload) || !Array.isArray(payload.candidates)) return null;
  const firstCandidate = payload.candidates[0];
  if (!isRecord(firstCandidate) || !isRecord(firstCandidate.content)) return null;
  const parts = firstCandidate.content.parts;
  if (!Array.isArray(parts)) return null;

  const textPart = parts.find(
    (part): part is Record<string, unknown> =>
      isRecord(part) && typeof part.text === "string",
  );
  return textPart && typeof textPart.text === "string" ? textPart.text : null;
}

async function extractWithGemini(
  problem: string,
  faculties: FacultyProfile[],
  apiKey: string,
): Promise<FacultyQueryTerms | null> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const vocabulary = {
    expertise: categoryTerms(faculties, "expertise"),
    subjects: categoryTerms(faculties, "subjects"),
    technologies: categoryTerms(faculties, "technologies"),
    skills: categoryTerms(faculties, "skills"),
    researchInterests: categoryTerms(faculties, "researchInterests"),
    departments: unique(faculties.map((faculty) => faculty.department)),
  };

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: [
                    "Extract concise matching terms from the student's problem.",
                    "Return only valid JSON with arrays for expertise, subjects, technologies, skills, researchInterests, projectTopics, and a department string (empty when not explicit).",
                    "Prefer terms from the supplied faculty vocabulary. Project topics should summarize the student's stated project and not assert facts about faculty. Do not infer the student's department unless stated.",
                    "Return at most 20 terms per array; each term and department must be at most 120 characters.",
                    `Faculty vocabulary: ${JSON.stringify(vocabulary)}`,
                    `Student problem: ${problem}`,
                  ].join("\n"),
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                expertise: { type: "ARRAY", items: { type: "STRING" } },
                subjects: { type: "ARRAY", items: { type: "STRING" } },
                technologies: { type: "ARRAY", items: { type: "STRING" } },
                skills: { type: "ARRAY", items: { type: "STRING" } },
                researchInterests: { type: "ARRAY", items: { type: "STRING" } },
                projectTopics: { type: "ARRAY", items: { type: "STRING" } },
                department: { type: "STRING" },
              },
              required: [
                "expertise",
                "subjects",
                "technologies",
                "skills",
                "researchInterests",
                "projectTopics",
                "department",
              ],
            },
          },
        }),
        signal: AbortSignal.timeout(8_000),
      },
    );

    if (!response.ok) return null;
    const text = readGeminiText(await response.json());
    if (!text) return null;

    try {
      return parseGeminiTerms(JSON.parse(text) as unknown);
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

async function extractProblemTerms(
  problem: string,
  faculties: FacultyProfile[],
): Promise<{ terms: FacultyQueryTerms; method: FacultyMatchResponse["extractionMethod"] }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    const terms = await extractWithGemini(problem, faculties, apiKey);
    if (terms) return { terms, method: "gemini" };
  }

  return {
    terms: extractKeywordTerms(problem, faculties),
    method: "keyword-fallback",
  };
}

function scoreCategory(queryTerms: string[], facultyTerms: string[]): CategoryScore {
  if (queryTerms.length === 0) return { score: 0, matchedTerms: [] };

  const matchedTerms = queryTerms.filter((queryTerm) =>
    facultyTerms.some((facultyTerm) => termSimilarity(queryTerm, facultyTerm) > 0),
  );
  const totalSimilarity = queryTerms.reduce((total, queryTerm) => {
    const bestMatch = facultyTerms.reduce(
      (best, facultyTerm) => Math.max(best, termSimilarity(queryTerm, facultyTerm)),
      0,
    );
    return total + bestMatch;
  }, 0);

  return {
    score: totalSimilarity / queryTerms.length,
    matchedTerms,
  };
}

function matchedFacultyTerms(queryTerms: string[], facultyTerms: string[]): string[] {
  const requirements = unique(queryTerms);
  return unique(facultyTerms).filter((facultyTerm) =>
    requirements.some((queryTerm) => termSimilarity(queryTerm, facultyTerm) > 0),
  );
}

function normalizeAdvisingAvailability(
  availability: FacultyAdvisingAvailability | null | undefined,
): Pick<FacultyMatch, "availabilityStatus" | "availabilityExpiresAt" | "availabilityExpired"> {
  if (!availability) {
    return {
      availabilityStatus: "unknown",
      availabilityExpiresAt: null,
      availabilityExpired: false,
    };
  }

  const expiresAt = availability.expiresAt ?? null;
  const expirationTime = expiresAt === null ? null : Date.parse(expiresAt);
  const invalidExpiry = expirationTime !== null && !Number.isFinite(expirationTime);
  const expired =
    availability.expired === true ||
    (expirationTime !== null && Number.isFinite(expirationTime) && expirationTime <= Date.now());
  const validStatus = ["available", "busy", "not_available", "unknown"].includes(
    availability.status,
  );

  return {
    availabilityStatus:
      expired || invalidExpiry || !validStatus ? "unknown" : availability.status,
    availabilityExpiresAt: expiresAt,
    availabilityExpired: expired,
  };
}

function buildMatchExplanation(
  match: Omit<FacultyMatch, "explanation">,
  studentDepartment: string | null,
): string {
  const evidence = [
    match.matchedExpertise.length
      ? `expertise: ${match.matchedExpertise.join(", ")}`
      : null,
    match.matchedSkills.length ? `skills: ${match.matchedSkills.join(", ")}` : null,
    match.matchedTechnologies.length
      ? `technologies: ${match.matchedTechnologies.join(", ")}`
      : null,
    match.matchedSubjects.length ? `subjects: ${match.matchedSubjects.join(", ")}` : null,
    match.relevantResearchInterests.length
      ? `research interests: ${match.relevantResearchInterests.join(", ")}`
      : null,
    match.matchedDepartment ? `department: ${match.matchedDepartment}` : null,
  ].filter((item): item is string => item !== null);

  if (evidence.length === 0) {
    return "No matching expertise, skills, technologies, subjects, research interests, or department were identified in the supplied faculty profile.";
  }

  const explanation = `Recommended based on matching supplied faculty information: ${evidence.join("; ")}.`;
  if (match.crossDepartmentMatch && studentDepartment) {
    return `Cross-department relevance: this profile is in ${match.facultyDepartment}, while the student's department is ${studentDepartment}. ${explanation}`;
  }
  return explanation;
}

function validateWeights(weights: MatchingWeights): MatchingWeights {
  const values = Object.values(weights);
  if (values.some((weight) => !Number.isFinite(weight) || weight < 0)) {
    throw new RangeError("Matching weights must be finite, non-negative numbers.");
  }
  if (values.every((weight) => weight === 0)) {
    throw new RangeError("At least one matching weight must be greater than zero.");
  }
  return weights;
}

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Ranks the supplied faculty directory against a natural-language student problem.
 * GEMINI_API_KEY enables Gemini extraction; failures and missing keys use local keywords.
 */
export async function matchFaculty(
  request: FacultyMatchRequest,
): Promise<FacultyMatchResponse> {
  const problem = request.problem.trim();
  if (!problem) throw new TypeError("A student problem is required.");
  if (request.limit !== undefined && (!Number.isInteger(request.limit) || request.limit < 1)) {
    throw new RangeError("The result limit must be a positive integer.");
  }

  const weights = validateWeights({
    ...DEFAULT_MATCHING_WEIGHTS,
    ...request.weights,
  });
  const { terms: extractedTerms, method } = await extractProblemTerms(
    problem,
    request.faculties,
  );
  const studentDepartment = request.studentDepartment?.trim() || null;
  const department = studentDepartment || extractedTerms.department;
  const queryByCategory: Record<ScoreCategory, string[]> = {
    expertise: unique([
      ...extractedTerms.expertise,
      ...extractedTerms.technologies,
      ...extractedTerms.skills,
    ]),
    subject: extractedTerms.subjects,
    research: unique([
      ...extractedTerms.researchInterests,
      ...extractedTerms.projectTopics,
    ]),
    department: department ? [department] : [],
  };

  const matches = request.faculties.map((faculty) => {
    const facultyByCategory: Record<ScoreCategory, string[]> = {
      expertise: unique([
        ...faculty.expertise,
        ...(faculty.technologies ?? []),
        ...(faculty.skills ?? []),
      ]),
      subject: faculty.subjects ?? [],
      research: faculty.researchInterests ?? [],
      department: [faculty.department],
    };
    const categoryScores = Object.fromEntries(
      (Object.keys(queryByCategory) as ScoreCategory[]).map((category) => [
        category,
        scoreCategory(queryByCategory[category], facultyByCategory[category]),
      ]),
    ) as Record<ScoreCategory, CategoryScore>;
    const activeCategories = (Object.keys(queryByCategory) as ScoreCategory[]).filter(
      (category) => queryByCategory[category].length > 0,
    );
    const activeWeight = activeCategories.reduce(
      (total, category) => total + weights[category],
      0,
    );
    const weightedScore =
      activeWeight === 0
        ? 0
        : activeCategories.reduce(
            (total, category) =>
              total + categoryScores[category].score * weights[category],
            0,
          ) / activeWeight;

    const matchedExpertise = matchedFacultyTerms(
      queryByCategory.expertise,
      faculty.expertise,
    );
    const matchedSkills = matchedFacultyTerms(
      queryByCategory.expertise,
      faculty.skills ?? [],
    );
    const matchedTechnologies = matchedFacultyTerms(
      queryByCategory.expertise,
      faculty.technologies ?? [],
    );
    const matchedSubjects = matchedFacultyTerms(
      queryByCategory.subject,
      faculty.subjects ?? [],
    );
    const relevantResearchInterests = matchedFacultyTerms(
      queryByCategory.research,
      faculty.researchInterests ?? [],
    );
    const matchedDepartment =
      queryByCategory.department.some(
        (term) => termSimilarity(term, faculty.department) > 0,
      )
        ? faculty.department
        : null;
    const crossDepartmentMatch =
      studentDepartment !== null &&
      normalizeTerm(studentDepartment) !== normalizeTerm(faculty.department);
    const advisingAvailability = normalizeAdvisingAvailability(
      faculty.advisingAvailability,
    );

    const match = {
      facultyId: faculty.id,
      score: roundScore(weightedScore * 100),
      breakdown: {
        expertise: roundScore(categoryScores.expertise.score * 100),
        subject: roundScore(categoryScores.subject.score * 100),
        research: roundScore(categoryScores.research.score * 100),
        department: roundScore(categoryScores.department.score * 100),
      },
      matchedTerms: unique(
        activeCategories.flatMap((category) => categoryScores[category].matchedTerms),
      ),
      matchedExpertise,
      matchedSkills,
      matchedTechnologies,
      matchedSubjects,
      relevantResearchInterests,
      matchedDepartment,
      facultyDepartment: faculty.department,
      crossDepartmentMatch,
      ...advisingAvailability,
    };

    return {
      ...match,
      explanation: buildMatchExplanation(match, studentDepartment),
    } satisfies FacultyMatch;
  }).filter(
    (match) =>
      match.matchedExpertise.length > 0 ||
      match.matchedSkills.length > 0 ||
      match.matchedTechnologies.length > 0 ||
      match.matchedSubjects.length > 0 ||
      match.relevantResearchInterests.length > 0,
  );

  matches.sort(
    (left, right) =>
      right.score - left.score || left.facultyId.localeCompare(right.facultyId),
  );

  const bestMatch = matches[0] ?? null;
  const alternativeSuggestions =
    bestMatch?.availabilityStatus === "busy" ||
    bestMatch?.availabilityStatus === "not_available"
      ? matches
          .slice(1)
          .filter(
            (match) =>
              match.availabilityStatus === "available" ||
              match.availabilityStatus === "unknown",
          )
          .sort((left, right) => {
            const availabilityOrder = (status: AdvisingAvailabilityStatus) =>
              status === "available" ? 0 : 1;
            return (
              availabilityOrder(left.availabilityStatus) -
                availabilityOrder(right.availabilityStatus) ||
              right.score - left.score ||
              left.facultyId.localeCompare(right.facultyId)
            );
          })
      : [];

  return {
    matches: request.limit ? matches.slice(0, request.limit) : matches,
    bestMatch,
    alternativeSuggestions: request.limit
      ? alternativeSuggestions.slice(0, request.limit)
      : alternativeSuggestions,
    extractedTerms,
    extractionMethod: method,
  };
}
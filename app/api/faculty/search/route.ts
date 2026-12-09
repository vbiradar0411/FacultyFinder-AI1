import { facultyDirectory } from "../../../server/faculty-directory";
import type { FacultyMatch, FacultySearchResponse } from "../../../services/faculty-search";

const stopWords = new Set([
  "about", "after", "also", "and", "are", "for", "from", "help", "how", "into",
  "looking", "that", "the", "their", "them", "they", "this", "want", "with",
]);

function tokenize(value: string) {
  return value.toLowerCase().match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !stopWords.has(word))
    .map((word) => word.endsWith("s") ? word.slice(0, -1) : word) ?? [];
}

function searchFaculty(query: string): FacultySearchResponse {
  const queryWords = new Set(tokenize(query));
  const scored = facultyDirectory.map((profile) => {
    const expertiseHits = profile.expertise.filter((area) => {
      const words = tokenize(area);
      return words.some((word) => queryWords.has(word));
    });
    const keywordHits = profile.keywords.filter((keyword) => {
      return tokenize(keyword).some((word) => queryWords.has(word));
    });
    const matchingTerms = [...new Set([...expertiseHits, ...keywordHits])];
    const matchScore = matchingTerms.length === 0
      ? 35
      : Math.min(98, 40 + expertiseHits.length * 13 + keywordHits.length * 6);
    const matchingExplanation = expertiseHits.length > 0
      ? `Your question mentions ${keywordHits.slice(0, 3).join(", ") || "related topics"}, which connects with this faculty member’s work in ${expertiseHits.slice(0, 2).join(" and ")}.`
      : "No direct topic overlap was found. This profile is included as a lower-relevance alternative.";

    const result: FacultyMatch = {
      id: profile.id,
      name: profile.name,
      title: profile.title,
      department: profile.department,
      school: profile.school,
      expertise: profile.expertise,
      researchSummary: profile.researchSummary,
      matchScore,
      matchingExplanation,
      availability: profile.availability,
      availabilityDetail: profile.availabilityDetail,
      availabilityUpdatedAt: profile.availabilityUpdatedAt,
      availabilitySource: profile.availabilitySource,
      lastUpdatedAt: profile.lastUpdatedAt,
      informationSource: profile.informationSource,
      verification: profile.verification,
      verificationDetail: profile.verificationDetail,
    };

    return { result, matchCount: matchingTerms.length };
  }).sort((left, right) => right.result.matchScore - left.result.matchScore
    || right.matchCount - left.matchCount
    || left.result.name.localeCompare(right.result.name));

  const recommendations = scored
    .filter(({ matchCount }) => matchCount > 0)
    .slice(0, 3)
    .map(({ result }) => result);
  const recommendationIds = new Set(recommendations.map(({ id }) => id));
  const alternativesPool = scored
    .filter(({ result }) => !recommendationIds.has(result.id))
    .map(({ result }) => result);
  const adjacent = alternativesPool.slice(0, 3);
  const broader = alternativesPool.slice(3);

  const alternatives: FacultySearchResponse["alternatives"] = [];
  if (adjacent.length > 0) {
    alternatives.push({
      id: "adjacent",
      title: "Explore adjacent expertise",
      description: "These researchers approach related questions from a different angle.",
      faculty: adjacent,
    });
  }
  if (broader.length > 0) {
    alternatives.push({
      id: "broader",
      title: "Broaden your search",
      description: "A few more faculty profiles to spark another direction.",
      faculty: broader,
    });
  }

  return { query, recommendations, alternatives };
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || !("query" in body) || typeof body.query !== "string") {
    return Response.json({ error: "Enter a research question to search faculty." }, { status: 400 });
  }

  const query = body.query.trim();
  if (query.length < 8) {
    return Response.json({ error: "Add a little more detail to your research question." }, { status: 400 });
  }
  if (query.length > 1000) {
    return Response.json({ error: "Research questions must be 1,000 characters or fewer." }, { status: 400 });
  }

  return Response.json(searchFaculty(query));
}

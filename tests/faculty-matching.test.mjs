import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFacultyExpertiseNetwork,
  findRelatedFaculty,
  matchFaculty,
} from "../lib/server/faculty-matching.ts";

delete process.env.GEMINI_API_KEY;

const matchingFaculty = {
  id: "faculty-ml",
  expertise: ["machine learning"],
  subjects: ["statistics"],
  technologies: ["Python"],
  skills: ["model evaluation"],
  researchInterests: ["natural language processing"],
  department: "Computer Science",
};

const subjectFaculty = {
  id: "faculty-subject",
  expertise: ["database systems"],
  subjects: ["machine learning"],
  department: "Information Systems",
};

const verifiedNetworkFaculty = [
  {
    id: "network-cs",
    expertise: ["machine learning"],
    subjects: ["statistics"],
    technologies: ["Python"],
    skills: ["model evaluation"],
    researchInterests: ["natural language processing"],
    department: "Computer Science",
    isVerified: true,
  },
  {
    id: "network-statistics",
    expertise: ["machine learning"],
    subjects: ["statistics"],
    technologies: ["Python"],
    skills: ["model evaluation"],
    researchInterests: ["natural language processing"],
    department: "Statistics",
    isVerified: true,
  },
  {
    id: "network-same-department-only",
    expertise: ["geology"],
    subjects: ["mineralogy"],
    department: "Computer Science",
    isVerified: true,
  },
  {
    id: "network-unverified",
    expertise: ["machine learning"],
    subjects: ["statistics"],
    department: "Computer Science",
    isVerified: false,
  },
  {
    id: "network-verification-missing",
    expertise: ["machine learning"],
    subjects: ["statistics"],
    department: "Computer Science",
  },
];

async function withGeminiFetch(fetchImplementation, callback) {
  const previousApiKey = process.env.GEMINI_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = "test-key";
  globalThis.fetch = fetchImplementation;

  try {
    return await callback();
  } finally {
    globalThis.fetch = previousFetch;
    if (previousApiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousApiKey;
  }
}

function geminiResponse(terms) {
  return {
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(terms) }] } }],
    }),
  };
}

test("keyword fallback extracts supplied profile terms and ranks a strong match first", async () => {
  const result = await matchFaculty({
    problem:
      "I need machine learning, statistics, Python, model evaluation, natural language processing, and Computer Science guidance.",
    faculties: [matchingFaculty],
  });

  assert.equal(result.extractionMethod, "keyword-fallback");
  assert.deepEqual(result.extractedTerms.expertise, ["machine learning"]);
  assert.deepEqual(result.extractedTerms.subjects, ["statistics"]);
  assert.deepEqual(result.extractedTerms.technologies, ["Python"]);
  assert.deepEqual(result.extractedTerms.skills, ["model evaluation"]);
  assert.deepEqual(result.extractedTerms.researchInterests, ["natural language processing"]);
  assert.equal(result.extractedTerms.department, "Computer Science");
  assert.equal(result.matches[0].facultyId, "faculty-ml");
  assert.equal(result.matches[0].score, 100);
  assert.ok(result.matches[0].matchedTerms.includes("Python"));
  assert.ok(result.matches[0].matchedTerms.includes("model evaluation"));
  assert.deepEqual(result.matches[0].matchedExpertise, ["machine learning"]);
  assert.deepEqual(result.matches[0].matchedSkills, ["model evaluation"]);
  assert.deepEqual(result.matches[0].matchedTechnologies, ["Python"]);
  assert.deepEqual(result.matches[0].matchedSubjects, ["statistics"]);
  assert.deepEqual(result.matches[0].relevantResearchInterests, [
    "natural language processing",
  ]);
  assert.equal(result.matches[0].matchedDepartment, "Computer Science");
  assert.match(result.matches[0].explanation, /machine learning/);
  assert.match(result.matches[0].explanation, /model evaluation/);
  assert.match(result.matches[0].explanation, /statistics/);
});

test("configured weights change the relative ranking", async () => {
  const request = {
    problem: "machine learning",
    faculties: [matchingFaculty, subjectFaculty],
  };

  const expertiseWeighted = await matchFaculty(request);
  const subjectWeighted = await matchFaculty({
    ...request,
    weights: { expertise: 0, subject: 100, research: 0, department: 0 },
  });

  assert.equal(expertiseWeighted.matches[0].facultyId, "faculty-ml");
  assert.equal(subjectWeighted.matches[0].facultyId, "faculty-subject");
  assert.ok(subjectWeighted.matches.every(({ score }) => score >= 0 && score <= 100));
});

test("cross-department faculty are recommended for matching expertise with clear reasons", async () => {
  const result = await matchFaculty({
    problem: "I need help with machine learning and Python",
    studentDepartment: "Fine Arts",
    faculties: [
      matchingFaculty,
      subjectFaculty,
      {
        id: "faculty-unrelated",
        expertise: ["geology"],
        subjects: ["marine biology"],
        department: "Earth Sciences",
      },
    ],
  });

  assert.deepEqual(result.matches.map(({ facultyId }) => facultyId), [
    matchingFaculty.id,
    subjectFaculty.id,
  ]);
  assert.equal(result.matches[0].facultyDepartment, "Computer Science");
  assert.equal(result.matches[0].crossDepartmentMatch, true);
  assert.deepEqual(result.matches[0].matchedExpertise, ["machine learning"]);
  assert.deepEqual(result.matches[0].matchedTechnologies, ["Python"]);
  assert.match(result.matches[0].explanation, /Cross-department relevance/);
  assert.match(result.matches[0].explanation, /Fine Arts/);
  assert.match(result.matches[0].explanation, /Computer Science/);
  assert.match(result.matches[0].explanation, /machine learning/);
  assert.deepEqual(result.matches[1].matchedSubjects, ["machine learning"]);
});

test("department-only matches are excluded as irrelevant", async () => {
  const result = await matchFaculty({
    problem: "Please help me find faculty in Computer Science",
    studentDepartment: "Computer Science",
    faculties: [matchingFaculty],
  });

  assert.deepEqual(result.matches, []);
});

test("busy or unavailable best matches remain visible with safe alternatives", async () => {
  const futureExpiry = new Date(Date.now() + 60_000).toISOString();
  const expiredAlternative = {
    id: "faculty-expired",
    expertise: ["machine learning"],
    department: "Statistics",
    advisingAvailability: {
      status: "available",
      expiresAt: new Date(Date.now() - 1_000).toISOString(),
    },
  };
  const unavailableAlternative = {
    id: "faculty-unavailable",
    expertise: ["machine learning"],
    department: "Mathematics",
    advisingAvailability: { status: "not_available" },
  };

  for (const topStatus of ["busy", "not_available"]) {
    const result = await matchFaculty({
      problem: "I need help with machine learning and Python",
      faculties: [
        {
          ...matchingFaculty,
          advisingAvailability: { status: topStatus, expiresAt: futureExpiry },
        },
        {
          ...subjectFaculty,
          advisingAvailability: { status: "available", expiresAt: futureExpiry },
        },
        expiredAlternative,
        unavailableAlternative,
      ],
    });

    assert.equal(result.bestMatch.facultyId, matchingFaculty.id);
    assert.equal(result.matches[0].facultyId, matchingFaculty.id);
    assert.equal(result.bestMatch.availabilityStatus, topStatus);
    assert.deepEqual(
      result.alternativeSuggestions.map(({ facultyId }) => facultyId),
      [subjectFaculty.id, expiredAlternative.id],
    );
    assert.equal(result.alternativeSuggestions[0].availabilityStatus, "available");
    assert.equal(result.alternativeSuggestions[1].availabilityStatus, "unknown");
    assert.equal(result.alternativeSuggestions[1].availabilityExpired, true);
    assert.ok(
      result.alternativeSuggestions.every(
        ({ availabilityStatus }) => availabilityStatus !== "busy" && availabilityStatus !== "not_available",
      ),
    );
  }
});

test("unknown best-match availability does not trigger available alternatives", async () => {
  const result = await matchFaculty({
    problem: "machine learning and Python",
    faculties: [matchingFaculty, subjectFaculty],
  });

  assert.equal(result.bestMatch.availabilityStatus, "unknown");
  assert.deepEqual(result.alternativeSuggestions, []);
});

test("expertise network links verified shared subjects, skills, research, technologies and departments", () => {
  const network = buildFacultyExpertiseNetwork(verifiedNetworkFaculty);
  const directedRelationships = network.relationships.filter(
    ({ facultyId }) => facultyId === "network-cs",
  );

  assert.deepEqual(
    network.nodes.map(({ facultyId }) => facultyId),
    ["network-cs", "network-statistics", "network-same-department-only"],
  );
  assert.equal(directedRelationships.length, 1);
  assert.equal(directedRelationships[0].relatedFacultyId, "network-statistics");
  assert.deepEqual(directedRelationships[0].sharedExpertise, ["machine learning"]);
  assert.deepEqual(directedRelationships[0].sharedSubjects, ["statistics"]);
  assert.deepEqual(directedRelationships[0].sharedSkills, ["model evaluation"]);
  assert.deepEqual(directedRelationships[0].sharedTechnologies, ["Python"]);
  assert.deepEqual(directedRelationships[0].sharedResearchInterests, [
    "natural language processing",
  ]);
  assert.equal(directedRelationships[0].sharedDepartment, null);
  assert.match(directedRelationships[0].explanation, /verified shared faculty data/);
  assert.equal(network.relationships.length, 2);
});

test("related faculty query is verified-only and department overlap alone creates no link", () => {
  const related = findRelatedFaculty("network-cs", verifiedNetworkFaculty);

  assert.deepEqual(related.map(({ facultyId }) => facultyId), ["network-statistics"]);
  assert.equal(related[0].department, "Statistics");
  assert.deepEqual(related[0].relationship.sharedDimensions, [
    "expertise",
    "subjects",
    "skills",
    "technologies",
    "researchInterests",
  ]);
  assert.deepEqual(findRelatedFaculty("network-unverified", verifiedNetworkFaculty), []);
  assert.deepEqual(findRelatedFaculty("network-same-department-only", verifiedNetworkFaculty), []);
  assert.deepEqual(findRelatedFaculty("missing-id", verifiedNetworkFaculty), []);
});

test("expertise network supports empty data and validates related-faculty limits", async () => {
  assert.deepEqual(buildFacultyExpertiseNetwork([]), { nodes: [], relationships: [] });
  assert.throws(
    () => findRelatedFaculty("network-cs", verifiedNetworkFaculty, 0),
    /positive integer/i,
  );
});

test("empty faculty datasets return no matches and empty extracted terms", async () => {
  const result = await matchFaculty({
    problem: "Help with an unfamiliar project",
    faculties: [],
  });

  assert.deepEqual(result.matches, []);
  assert.deepEqual(result.extractedTerms, {
    expertise: [],
    subjects: [],
    technologies: [],
    skills: [],
    researchInterests: [],
    projectTopics: [],
    department: null,
  });
  assert.equal(result.extractionMethod, "keyword-fallback");
});

test("profiles without matching faculty data are excluded", async () => {
  const result = await matchFaculty({
    problem: "machine learning",
    faculties: [{ id: "faculty-empty", expertise: [], department: "Unknown" }],
  });

  assert.deepEqual(result.matches, []);
});

test("invalid input and invalid weights are rejected", async () => {
  await assert.rejects(
    matchFaculty({ problem: "  ", faculties: [] }),
    /student problem is required/i,
  );
  await assert.rejects(
    matchFaculty({
      problem: "machine learning",
      faculties: [matchingFaculty],
      weights: { expertise: -1, subject: 25, research: 20, department: 15 },
    }),
    /finite, non-negative/i,
  );
});

test("Gemini extracts validated structured terms including project topics", async () => {
  const geminiTerms = {
    expertise: ["machine learning"],
    subjects: ["statistics"],
    technologies: ["Python"],
    skills: ["model evaluation"],
    researchInterests: ["natural language processing"],
    projectTopics: ["text classification"],
    department: "",
  };

  const result = await withGeminiFetch(
    async () => geminiResponse(geminiTerms),
    () =>
      matchFaculty({
        problem: "Build a machine learning text classification project with Python",
        faculties: [matchingFaculty],
      }),
  );

  assert.equal(result.extractionMethod, "gemini");
  assert.deepEqual(result.extractedTerms.projectTopics, ["text classification"]);
  assert.equal(result.matches[0].facultyId, matchingFaculty.id);
  assert.deepEqual(result.matches[0].relevantResearchInterests, [
    "natural language processing",
  ]);
  assert.doesNotMatch(result.matches[0].explanation, /text classification/);
});

test("invalid Gemini data and API errors use the keyword fallback", async () => {
  const malformedResponse = geminiResponse({
    expertise: ["machine learning"],
    subjects: [],
    technologies: [],
    skills: [],
    researchInterests: [],
    department: "",
  });
  const responses = [
    malformedResponse,
    { ok: false, json: async () => ({}) },
    { ok: true, json: async () => { throw new SyntaxError("invalid JSON"); } },
  ];

  for (const response of responses) {
    const result = await withGeminiFetch(
      async () => response,
      () =>
        matchFaculty({
          problem: "machine learning and Python",
          faculties: [matchingFaculty],
        }),
    );

    assert.equal(result.extractionMethod, "keyword-fallback");
    assert.deepEqual(result.extractedTerms.expertise, ["machine learning"]);
    assert.deepEqual(result.extractedTerms.technologies, ["Python"]);
  }
});

test("Gemini network failures and timeouts use the keyword fallback", async () => {
  for (const failure of [
    new TypeError("network unavailable"),
    new DOMException("request timed out", "TimeoutError"),
  ]) {
    const result = await withGeminiFetch(
      async (_url, options) => {
        assert.ok(options.signal instanceof AbortSignal);
        throw failure;
      },
      () =>
        matchFaculty({
          problem: "machine learning",
          faculties: [matchingFaculty],
        }),
    );

    assert.equal(result.extractionMethod, "keyword-fallback");
    assert.equal(result.matches[0].facultyId, matchingFaculty.id);
  }
});
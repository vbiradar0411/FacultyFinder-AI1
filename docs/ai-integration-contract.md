# AI matching integration contract

## Current API boundary

The existing backend endpoint remains `POST /api/student/queries` with request body `{ "question": "..." }`. Its current response is `{ data: { query, source }, error: null }`; it does not yet include ranked matching recommendations. Do not add a parallel matching endpoint.

The matcher response DTO is defined in `lib/shared/faculty-matching.ts`. Client code can import those types without importing the server-only matcher module. Its runtime result contains:

- `matches`: ranked eligible faculty, each with a `facultyId`, score, matched profile evidence, availability state, and explanation.
- `bestMatch`: the original highest-ranked eligible match or `null`.
- `alternativeSuggestions`: relevant alternatives only when the best match is Busy or Not Available.
- `extractedTerms` and `extractionMethod`.

## Proposed extension to the existing query response

When the backend integration is ready, extend the existing POST success payload rather than creating a new route:

```json
{
  "data": {
    "query": {
      "id": "...",
      "question": "...",
      "answer": "...",
      "matched_faculty_ids": ["..."],
      "created_at": "..."
    },
    "recommendations": {
      "matches": [],
      "bestMatch": null,
      "alternativeSuggestions": [],
      "extractedTerms": {
        "expertise": [],
        "subjects": [],
        "technologies": [],
        "skills": [],
        "researchInterests": [],
        "projectTopics": [],
        "department": null
      },
      "extractionMethod": "keyword-fallback"
    },
    "source": { "faculty": "supabase", "answer": "gemini" }
  },
  "error": null
}
```

The `recommendations` property above is a proposed contract—not part of the current backend response yet. The frontend should render optional/absent recommendations safely until backend integration is merged.

## Backend data mapping requirements

Map only existing, verified backend fields:

- `id` → `FacultyProfile.id`
- `department_name` → `FacultyProfile.department`
- `expertise` → `FacultyProfile.expertise`
- `is_verified === true` → `FacultyProfile.isVerified`
- normalized presence `advising_status`, `advising_expires_at`, and `advising_expired` → `advisingAvailability`

Do not infer missing subjects, skills, technologies, or research interests from bios/titles. The backend's scheduled time-slot endpoint is not live advising availability. Missing or expired advising status remains `unknown`.

## Repository integration boundary

The matcher and shared client DTO currently live in the outer `ai-integration` repository. The backend is a separate nested Git repository and does not have a package dependency on the outer source. Do not import files across that boundary in production until the repositories establish a shared package or move the matcher into the backend as its single canonical implementation. The current backend `/api/student/queries` route is therefore unchanged in this stage.

"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  CircleHelp,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { AppShell } from "./app-shell";
import { Card, LoadingState } from "./ui";
import {
  facultySearchService,
  type FacultyAvailability,
  type FacultyMatch,
  type FacultyVerification,
} from "../services/faculty-search";
import { getAvailabilityLabel } from "../services/faculty-availability";

const starterQuery = "I’m interested in wearable sensors to monitor movement disorders and improve accessibility.";

const suggestions = [
  "How can machine learning help with early disease detection?",
  "I want to understand how urban growth affects local biodiversity.",
  "What makes learning environments better for student wellbeing?",
];

export function FacultyDiscovery() {
  const [query, setQuery] = useState(starterQuery);
  const [recommendations, setRecommendations] = useState<FacultyMatch[]>([]);
  const [alternatives, setAlternatives] = useState<{ id: string; title: string; description: string; faculty: FacultyMatch[] }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const activeRequest = useRef<AbortController | null>(null);
  const profilesFound = recommendations.length + alternatives.reduce((total, group) => total + group.faculty.length, 0);

  const search = useCallback(async (searchQuery: string) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setIsLoading(true);
    setError("");

    try {
      const response = await facultySearchService.search(searchQuery, controller.signal);
      setRecommendations(response.recommendations);
      setAlternatives(response.alternatives);
    } catch (searchError) {
      if (controller.signal.aborted) return;
      setError(searchError instanceof Error ? searchError.message : "Faculty search could not be completed.");
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    activeRequest.current = controller;

    async function loadInitialRecommendations() {
      try {
        const response = await facultySearchService.search(starterQuery, controller.signal);
        if (controller.signal.aborted) return;
        setRecommendations(response.recommendations);
        setAlternatives(response.alternatives);
      } catch (initialSearchError) {
        if (controller.signal.aborted) return;
        setError(initialSearchError instanceof Error
          ? initialSearchError.message
          : "Faculty search could not be completed.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadInitialRecommendations();
    return () => controller.abort();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanQuery = query.trim();
    if (cleanQuery.length < 8) {
      setError("Add a little more detail so we can find relevant faculty.");
      return;
    }
    void search(cleanQuery);
  }

  function toggleSaved(id: string) {
    setSavedIds((current) => current.includes(id)
      ? current.filter((savedId) => savedId !== id)
      : [...current, id]);
  }

  return (
    <AppShell role="student" activeItem="Faculty directory">
      <div className="discovery-content">
        <div className="discovery-heading">
          <div>
            <span className="eyebrow">STUDENT FACULTY DISCOVERY</span>
            <h1>Find the right research partner</h1>
            <p>Start with a question, an idea, or a problem you want to explore.</p>
          </div>
          <span className="discovery-count"><UsersRound size={15} /> {isLoading ? "Searching profiles" : `${profilesFound} faculty profiles`}</span>
        </div>

        <Card className="discovery-search-card">
          <div className="search-card-heading">
            <span className="search-sparkle"><Sparkles size={17} /></span>
            <div><h2>What are you curious about?</h2><p>Share your research question in your own words. The more context, the better.</p></div>
          </div>
          <form onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="research-question">Describe your research question or problem</label>
            <textarea
              id="research-question"
              className="research-input"
              maxLength={1000}
              placeholder="For example: I’m interested in wearable sensors to monitor movement disorders and improve accessibility."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="search-form-footer">
              <span>{query.length}/1,000 characters</span>
              <button className="button button-primary search-submit" type="submit" disabled={isLoading || query.trim().length < 8}>
                <Search size={16} /> Find faculty
              </button>
            </div>
          </form>
          <div className="suggestion-row">
            <span>Try asking</span>
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                onClick={() => {
                  setQuery(suggestion);
                  void search(suggestion);
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </Card>

        <div className="recommendation-heading">
          <div>
            <span className="eyebrow">PERSONALIZED FOR YOUR QUESTION</span>
            <h2>Faculty recommendations</h2>
          </div>
          {!isLoading && !error && <span className="results-caption">{recommendations.length} relevant profiles</span>}
        </div>

        {isLoading && <Card className="search-loading"><LoadingState label="Finding faculty whose work fits your question…" /></Card>}
        {error && (
          <Card className="search-error" role="alert">
            <CircleHelp size={20} />
            <div><strong>We couldn’t complete that search.</strong><p>{error}</p></div>
            <button type="button" className="button button-outline" onClick={() => void search(query)}>Try again</button>
          </Card>
        )}
        {!isLoading && !error && recommendations.length === 0 && (
          <Card className="search-empty">
            <Search size={21} />
            <strong>No faculty matches yet</strong>
            <p>Try describing your topic with a different phrase or research area.</p>
          </Card>
        )}
        {!isLoading && !error && recommendations.length > 0 && (
          <div className="recommendation-list">
            {recommendations.map((faculty, index) => (
              <FacultyRecommendationCard
                key={faculty.id}
                faculty={faculty}
                rank={index + 1}
                saved={savedIds.includes(faculty.id)}
                onSave={() => toggleSaved(faculty.id)}
              />
            ))}
          </div>
        )}

        {!isLoading && !error && alternatives.map((group) => (
          <section className="alternative-section" key={group.id}>
            <div className="alternative-heading">
              <div><h2>{group.title}</h2><p>{group.description}</p></div>
              <span>{group.faculty.length} profiles</span>
            </div>
            <div className="alternative-grid">
              {group.faculty.map((faculty) => (
                <FacultyAlternativeCard
                  key={faculty.id}
                  faculty={faculty}
                  saved={savedIds.includes(faculty.id)}
                  onSave={() => toggleSaved(faculty.id)}
                />
              ))}
            </div>
          </section>
        ))}
        <p className="discovery-disclaimer"><CircleHelp size={13} /> Recommendations are a starting point. Verify project details with faculty before applying.</p>
      </div>
    </AppShell>
  );
}

function FacultyRecommendationCard({
  faculty,
  rank,
  saved,
  onSave,
}: {
  faculty: FacultyMatch;
  rank: number;
  saved: boolean;
  onSave: () => void;
}) {
  const initials = faculty.name.replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0, 2).map((part) => part[0]).join("");

  return (
    <Card className="faculty-result-card">
      <div className="result-card-main">
        <div className={`faculty-avatar faculty-avatar-${rank}`}>{initials}</div>
        <div className="faculty-identity">
          <div className="faculty-name-line"><h3><Link href={`/faculty/profiles/${faculty.id}`}>{faculty.name}</Link></h3><span className="faculty-title">{faculty.title}</span></div>
          <div className="faculty-department"><MapPin size={13} /> {faculty.department} <span>·</span> {faculty.school}</div>
          <p className="faculty-research-summary">{faculty.researchSummary}</p>
        </div>
        <div className="faculty-match-score">
          <span>{faculty.matchScore}%</span><small>match</small>
          <i><b style={{ width: `${faculty.matchScore}%` }} /></i>
        </div>
        <button className={`save-faculty${saved ? " is-saved" : ""}`} type="button" onClick={onSave} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${faculty.name}`}>
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="faculty-expertise">
        <span className="detail-label">EXPERTISE</span>
        <div>{faculty.expertise.map((area) => <span className="expertise-chip" key={area}>{area}</span>)}</div>
      </div>
      <div className="match-explanation"><Sparkles size={15} /><p><strong>Why this match</strong>{faculty.matchingExplanation}</p></div>
      <FacultyTrustDetails availability={faculty.availability} availabilityDetail={faculty.availabilityDetail} verification={faculty.verification} verificationDetail={faculty.verificationDetail} />
    </Card>
  );
}

function FacultyAlternativeCard({
  faculty,
  saved,
  onSave,
}: {
  faculty: FacultyMatch;
  saved: boolean;
  onSave: () => void;
}) {
  const initials = faculty.name.replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0, 2).map((part) => part[0]).join("");

  return (
    <Card className="alternative-faculty-card">
      <div className="alternative-card-top">
        <span className="faculty-avatar faculty-avatar-small">{initials}</span>
        <span className="alternative-score">{faculty.matchScore}% match</span>
        <button className={`save-faculty${saved ? " is-saved" : ""}`} type="button" onClick={onSave} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${faculty.name}`}>
          <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <h3><Link href={`/faculty/profiles/${faculty.id}`}>{faculty.name}</Link></h3>
      <span className="alternative-department">{faculty.department}</span>
      <div className="alternative-tags">{faculty.expertise.slice(0, 2).map((area) => <span key={area}>{area}</span>)}</div>
      <FacultyTrustDetails availability={faculty.availability} availabilityDetail={faculty.availabilityDetail} verification={faculty.verification} verificationDetail={faculty.verificationDetail} compact />
    </Card>
  );
}

function FacultyTrustDetails({
  availability,
  availabilityDetail,
  verification,
  verificationDetail,
  compact = false,
}: {
  availability: FacultyAvailability;
  availabilityDetail: string;
  verification: FacultyVerification;
  verificationDetail: string;
  compact?: boolean;
}) {
  return (
    <div className={`faculty-trust-details${compact ? " trust-details-compact" : ""}`}>
      <span className={`availability-status availability-${availability}`}>
        <i /> {getAvailabilityLabel(availability)}
      </span>
      <span className={`verification-status verification-${verification}`} title={verificationDetail}>
        {verification === "verified" ? <ShieldCheck size={14} /> : <CheckCircle2 size={14} />}
        {verification === "verified" ? "Verified" : "Review pending"}
      </span>
      {!compact && <span className="trust-detail-copy">{availabilityDetail} <span>·</span> {verificationDetail}</span>}
    </div>
  );
}


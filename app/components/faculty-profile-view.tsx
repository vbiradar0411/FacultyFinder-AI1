"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { Card } from "./ui";
import { formatUpdatedAt, getAvailabilityLabel } from "../services/faculty-availability";
import type { FacultyProfile } from "../services/faculty-search";
import { useFacultyProfile } from "./use-faculty-profile";

export function FacultyProfileView({
  initialProfile,
  showManageLink = false,
  backHref = "/student/search",
  backLabel = "Back to faculty discovery",
}: {
  initialProfile: FacultyProfile;
  showManageLink?: boolean;
  backHref?: string;
  backLabel?: string;
}) {
  const profile = useFacultyProfile(initialProfile);
  const initials = profile.name.replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0, 2).map((part) => part[0]).join("");

  return (
      <div className="faculty-profile-page">
        <Link className="profile-back-link" href={backHref}><ArrowLeft size={15} /> {backLabel}</Link>

        <div className="profile-page-heading">
          <div><span className="eyebrow">FACULTY PROFILE</span><h1>Meet your potential research mentor</h1></div>
          {showManageLink && <Link className="button button-outline profile-manage-link" href="/faculty/availability">Manage availability <ArrowUpRight size={15} /></Link>}
        </div>

        <Card className="faculty-profile-hero">
          <div className="profile-avatar-large">{initials}</div>
          <div className="profile-identity">
            <span className="profile-role-label">FACULTY MEMBER</span>
            <h2>{profile.name}</h2>
            <p>{profile.title}</p>
            <div className="profile-department"><Building2 size={15} /> {profile.department} <span>·</span> {profile.school}</div>
          </div>
          <div className="profile-verification">
            <span className={`verification-status verification-${profile.verification}`}>
              {profile.verification === "verified" ? <ShieldCheck size={16} /> : <CheckCircle2 size={16} />}
              {profile.verification === "verified" ? "Verified information" : "Review pending"}
            </span>
            <small>{profile.verificationDetail}</small>
          </div>
        </Card>

        <div className="profile-layout-grid">
          <div className="profile-main-column">
            <Card className="profile-detail-card">
              <div className="profile-section-title"><BookOpen size={17} /><h2>Research overview</h2></div>
              <p className="profile-research-summary">{profile.researchSummary}</p>
              <div className="profile-expertise">
                <h3>Expertise and research areas</h3>
                <div>{profile.expertise.map((area) => <span className="expertise-chip" key={area}>{area}</span>)}</div>
              </div>
            </Card>

            <Card className="profile-detail-card profile-source-card">
              <div className="profile-section-title"><ShieldCheck size={17} /><h2>Profile information</h2></div>
              <div className="profile-metadata-grid">
                <div><span>Last updated</span><strong>{formatUpdatedAt(profile.lastUpdatedAt)}</strong></div>
                <div><span>Information source</span><strong>{profile.informationSource}</strong></div>
              </div>
              <p className="profile-source-note">Information is shown with its source so you can confirm details before reaching out.</p>
            </Card>
          </div>

          <Card className="availability-profile-card">
            <div className="profile-section-title"><CalendarClock size={17} /><h2>Availability</h2></div>
            <span className={`availability-pill availability-pill-${profile.availability}`}>
              <i /> {getAvailabilityLabel(profile.availability)}
            </span>
            <p className="availability-description">{profile.availabilityDetail}</p>
            <div className="availability-metadata">
              <div><span>Last updated</span><strong>{formatUpdatedAt(profile.availabilityUpdatedAt)}</strong></div>
              <div><span>Information source</span><strong>{profile.availabilitySource}</strong></div>
            </div>
            <p className="availability-footnote">Availability may change. Confirm timing and openings directly with the faculty member.</p>
          </Card>
        </div>
      </div>
  );
}

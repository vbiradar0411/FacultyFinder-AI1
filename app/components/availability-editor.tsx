"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CheckCircle2, ShieldCheck } from "lucide-react";
import { AppShell } from "./app-shell";
import { Button, Card } from "./ui";
import {
  formatUpdatedAt,
  getAvailabilityLabel,
  localFacultyAvailabilityService,
} from "../services/faculty-availability";
import type { FacultyAvailability, FacultyProfile } from "../services/faculty-search";
import { useFacultyProfile } from "./use-faculty-profile";

const choices: { value: FacultyAvailability; description: string }[] = [
  { value: "available", description: "Open to new student conversations" },
  { value: "busy", description: "Limited capacity or a full schedule" },
  { value: "not_available", description: "Not taking on new students" },
  { value: "unknown", description: "I haven’t confirmed my availability" },
];

export function AvailabilityEditor({ initialProfile }: { initialProfile: FacultyProfile }) {
  const profile = useFacultyProfile(initialProfile);
  const [selectedStatus, setSelectedStatus] = useState<FacultyAvailability | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const availability = selectedStatus ?? profile.availability;
    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      await localFacultyAvailabilityService.update(profile.id, availability);
      setSelectedStatus(null);
      setMessage("Availability updated. This preview saves the change in this browser only.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Availability could not be updated.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppShell role="faculty" activeItem="Availability">
      <div className="availability-editor-page">
        <Link className="profile-back-link" href="/faculty"><ArrowLeft size={15} /> Back to faculty workspace</Link>
        <div className="profile-page-heading">
          <div><span className="eyebrow">FACULTY WORKSPACE</span><h1>Manage your availability</h1><p>Keep students informed about when you can take on a research conversation.</p></div>
          <Link className="button button-outline profile-manage-link" href="/faculty/profile">View public profile</Link>
        </div>

        <div className="availability-editor-grid">
          <Card className="availability-editor-card">
            <div className="profile-section-title"><CalendarClock size={18} /><h2>Set your current status</h2></div>
            <p className="availability-editor-intro">Choose the option that best describes your current capacity for new student researchers.</p>
            <form onSubmit={handleSubmit}>
              <fieldset className="availability-choice-list">
                <legend className="sr-only">Availability status</legend>
                {choices.map(({ value, description }) => (
                  <label className={`availability-choice${(selectedStatus ?? profile.availability) === value ? " availability-choice-selected" : ""}`} key={value}>
                    <input
                      type="radio"
                      name="availability"
                      value={value}
                      checked={(selectedStatus ?? profile.availability) === value}
                      onChange={() => {
                        setSelectedStatus(value);
                        setMessage("");
                      }}
                    />
                    <span className={`availability-choice-dot availability-dot-${value}`} />
                    <span className="availability-choice-copy"><strong>{getAvailabilityLabel(value)}</strong><small>{description}</small></span>
                    <span className="availability-choice-check" aria-hidden="true"><CheckCircle2 size={17} /></span>
                  </label>
                ))}
              </fieldset>
              {error && <p className="availability-form-message availability-form-error" role="alert">{error}</p>}
              {message && <p className="availability-form-message availability-form-success" role="status">{message}</p>}
              <div className="availability-form-actions">
                <span>Updates are self-reported.</span>
                <Button type="submit" isLoading={isSaving}>Save availability</Button>
              </div>
            </form>
          </Card>

          <Card className="availability-current-card">
            <span className="eyebrow">CURRENTLY DISPLAYED</span>
            <h2>{profile.name}</h2>
            <p>{profile.department}</p>
            <span className={`availability-pill availability-pill-${profile.availability}`}>
              <i /> {getAvailabilityLabel(profile.availability)}
            </span>
            <div className="availability-metadata">
              <div><span>Last updated</span><strong>{formatUpdatedAt(profile.availabilityUpdatedAt)}</strong></div>
              <div><span>Information source</span><strong>{profile.availabilitySource}</strong></div>
            </div>
            <div className="local-preview-notice"><ShieldCheck size={16} /><p><strong>Preview mode</strong> Changes are stored in this browser only and aren’t published to a shared faculty directory.</p></div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

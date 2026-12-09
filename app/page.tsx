"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { Button, Field } from "./components/ui";

const roles = [
  { id: "student", title: "Student", description: "Find the right mentor", icon: GraduationCap },
  { id: "faculty", title: "Faculty", description: "Guide future researchers", icon: BookOpenCheck },
  { id: "admin", title: "Admin", description: "Manage your institution", icon: ShieldCheck },
] as const;

export default function Home() {
  const router = useRouter();
  const [role, setRole] = useState<(typeof roles)[number]["id"]>("student");
  const [isLoading, setIsLoading] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    router.push(`/${role}`);
  }

  return (
    <main className="login-page">
      <section className="login-story" aria-label="About FacultyFinder">
        <Link className="brand brand-light" href="/" aria-label="FacultyFinder home">
          <span className="brand-mark"><Users size={20} strokeWidth={2.2} /></span>
          <span>facultyfinder<span className="brand-ai">.ai</span></span>
        </Link>
        <div className="story-content">
          <span className="eyebrow eyebrow-light"><span className="eyebrow-dot" /> BETTER RESEARCH STARTS HERE</span>
          <h1>Find your people.<br /><span>Do meaningful work.</span></h1>
          <p>Connect curious students with faculty who are doing the work that matters to them.</p>
          <div className="story-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>AR</span><span>MK</span><span>JL</span><span>+</span>
            </div>
            <p><strong>A community built around curiosity</strong><br />Thoughtful connections, made simpler.</p>
          </div>
        </div>
        <div className="story-footer">
          <span>Made for the next generation of research.</span>
          <span>© 2025 FacultyFinder AI</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-top">
          <span className="mobile-brand"><span className="brand-mark"><Users size={19} /></span> facultyfinder<span className="brand-ai">.ai</span></span>
          <a className="help-link" href="mailto:support@facultyfinder.ai">Need help?</a>
        </div>
        <div className="login-content">
          <div className="login-heading">
            <span className="eyebrow">WELCOME TO FACULTYFINDER</span>
            <h2>Sign in to your account</h2>
            <p>Pick up where your next great collaboration begins.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <Field id="email" label="University email" type="email" placeholder="you@university.edu" autoComplete="email" required />
            <Field id="password" label="Password" type="password" placeholder="Enter your password" autoComplete="current-password" required />

            <div className="form-options">
              <label className="remember-option"><input type="checkbox" /> <span>Remember me</span></label>
              <a href="mailto:support@facultyfinder.ai?subject=Password%20reset">Forgot password?</a>
            </div>

            <fieldset className="role-picker">
              <legend>Continue as</legend>
              <div className="role-options" role="radiogroup" aria-label="Choose your account role">
                {roles.map(({ id, title, description, icon: Icon }) => (
                  <button
                    className={`role-option${role === id ? " is-selected" : ""}`}
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={role === id}
                    onClick={() => setRole(id)}
                  >
                    <span className="role-icon"><Icon size={18} /></span>
                    <span className="role-copy"><strong>{title}</strong><small>{description}</small></span>
                    <span className="role-radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>

            <Button className="login-submit" type="submit" isLoading={isLoading}>
              Continue to dashboard <ArrowRight size={17} />
            </Button>
            <p className="preview-note">Interface preview — credentials aren’t verified yet.</p>
          </form>

          <p className="signup-prompt">New to FacultyFinder? <a href="mailto:support@facultyfinder.ai?subject=FacultyFinder%20access">Request access</a></p>
        </div>
      </section>
    </main>
  );
}

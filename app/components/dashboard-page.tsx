import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock3,
  GraduationCap,
  MessageSquareText,
  Microscope,
  Sparkles,
  Users,
} from "lucide-react";
import { AppShell } from "./app-shell";
import { Card, SectionHeading, StatusBadge } from "./ui";

export type DashboardRole = "student" | "faculty" | "admin";

const roleCopy = {
  student: {
    eyebrow: "MONDAY, OCTOBER 21, 2025",
    title: "Good morning, Jordan",
    intro: "Your next research opportunity might be closer than you think.",
    focus: "Your research interests are matching with faculty across campus.",
    cta: "Explore faculty",
    stats: [
      { label: "Strong matches", value: "12", change: "+3 this week", icon: Sparkles, tone: "violet" },
      { label: "Saved faculty", value: "08", change: "Across 4 departments", icon: BookOpenCheck, tone: "blue" },
      { label: "Upcoming meetings", value: "01", change: "Next: Wed, 2:30 PM", icon: CalendarDays, tone: "green" },
    ],
  },
  faculty: {
    eyebrow: "MONDAY, OCTOBER 21, 2025",
    title: "Welcome back, Elaine",
    intro: "A few thoughtful connections are waiting for your attention.",
    focus: "Three students have requested a conversation about your work.",
    cta: "Review requests",
    stats: [
      { label: "Student requests", value: "03", change: "2 new this week", icon: MessageSquareText, tone: "violet" },
      { label: "Profile views", value: "48", change: "+12% this month", icon: Users, tone: "blue" },
      { label: "Office hours", value: "04", change: "Next: Tue, 11:00 AM", icon: CalendarDays, tone: "green" },
    ],
  },
  admin: {
    eyebrow: "MONDAY, OCTOBER 21, 2025",
    title: "Good morning, Alex",
    intro: "Here’s what’s happening across your research community.",
    focus: "Five faculty profiles are ready for a quick review.",
    cta: "Review profiles",
    stats: [
      { label: "Active students", value: "1,284", change: "+8.4% this semester", icon: GraduationCap, tone: "violet" },
      { label: "Faculty onboarded", value: "216", change: "+14 this month", icon: Users, tone: "blue" },
      { label: "Open reviews", value: "05", change: "Oldest: 2 days ago", icon: ClipboardCheck, tone: "green" },
    ],
  },
} satisfies Record<DashboardRole, {
  eyebrow: string;
  title: string;
  intro: string;
  focus: string;
  cta: string;
  stats: { label: string; value: string; change: string; icon: typeof Sparkles; tone: string }[];
}>;

export function DashboardPage({ role }: { role: DashboardRole }) {
  const copy = roleCopy[role];
  const ctaHref = role === "student"
    ? "/student/search"
    : `/${role}#${role === "faculty" ? "requests" : "faculty"}`;

  return (
    <AppShell role={role}>
      <div className="dashboard-content">
        <div className="dashboard-intro">
          <div>
            <span className="eyebrow">{copy.eyebrow}</span>
            <h1>{copy.title}</h1>
            <p>{copy.intro}</p>
          </div>
          <button type="button" className="date-filter"><CalendarDays size={16} /> This semester</button>
        </div>

        <section className={`welcome-banner welcome-${role}`}>
          <div className="welcome-copy">
            <span className="welcome-kicker"><Sparkles size={15} /> A LITTLE MOMENTUM</span>
            <h2>{copy.focus}</h2>
            <Link href={ctaHref} className="text-link">
              {copy.cta} <ArrowRight size={16} />
            </Link>
          </div>
          <div className="banner-art" aria-hidden="true">
            <span className="orbit orbit-one" /><span className="orbit orbit-two" />
            <span className="orbit-center"><Microscope size={31} strokeWidth={1.5} /></span>
            <span className="orbit-dot orbit-dot-one" /><span className="orbit-dot orbit-dot-two" />
          </div>
        </section>

        <section className="stats-grid" aria-label="Your activity at a glance">
          {copy.stats.map(({ label, value, change, icon: Icon, tone }) => (
            <Card className="stat-card" key={label}>
              <div className="stat-card-top">
                <span>{label}</span>
                <span className={`stat-icon stat-${tone}`}><Icon size={18} strokeWidth={1.8} /></span>
              </div>
              <strong className="stat-value">{value}</strong>
              <span className="stat-change">{change}</span>
              <span className="stat-sparkline" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
            </Card>
          ))}
        </section>

        {role === "student" && <StudentSections />}
        {role === "faculty" && <FacultySections />}
        {role === "admin" && <AdminSections />}
        <footer className="dashboard-footer"><span>FacultyFinder AI</span><span>Helping good ideas find each other.</span></footer>
      </div>
    </AppShell>
  );
}

function StudentSections() {
  return (
    <div className="dashboard-columns">
      <section id="faculty" className="section-block">
        <SectionHeading
          title="Find your research match"
          description="Describe the question you’re exploring and discover relevant faculty."
          action={<Link className="subtle-link" href="/student/search">Open search <ArrowRight size={15} /></Link>}
        />
        <Card className="discovery-prompt-card">
          <div className="discovery-prompt-icon"><Sparkles size={18} /></div>
          <div>
            <strong>Start with what you want to solve</strong>
            <p>FacultyFinder will suggest researchers whose expertise fits your question.</p>
            <Link href="/student/search">Describe your research idea <ArrowRight size={15} /></Link>
          </div>
        </Card>
      </section>

      <section id="meetings" className="section-block">
        <SectionHeading title="Coming up" description="A little time set aside for big ideas." />
        <Card className="appointment-card">
          <div className="appointment-date"><span>WED</span><strong>23</strong><small>OCT</small></div>
          <div className="appointment-info">
            <StatusBadge status="Scheduled" />
            <strong>Research introduction</strong>
            <span>Research host · Cognitive Science Lab</span>
            <small><Clock3 size={14} /> 2:30 – 3:00 PM · North Hall, 214</small>
          </div>
          <button type="button" className="more-button" aria-label="More meeting options">···</button>
        </Card>
        <Card className="shortlist-card" id="shortlist">
          <div className="shortlist-icon"><BookOpenCheck size={18} /></div>
          <div><strong>Your shortlist is taking shape</strong><p>You’ve saved 8 faculty. Compare their research and find your fit.</p></div>
          <ArrowUpRight size={17} className="shortlist-arrow" />
        </Card>
      </section>
    </div>
  );
}

function FacultySections() {
  return (
    <div className="dashboard-columns">
      <section id="requests" className="section-block">
        <SectionHeading
          title="Student requests"
          description="Students interested in the work you do."
          action={<Link className="subtle-link" href="#requests">View inbox <ArrowRight size={15} /></Link>}
        />
        <Card className="request-card">
          {[
            { initials: "AT", name: "Avery Thompson", year: "Junior · Biology", interest: "Interested in your work on neural development", status: "Pending" as const, tone: "lavender" },
            { initials: "NL", name: "Noah Lee", year: "Sophomore · Psychology", interest: "Looking for a summer research opportunity", status: "Pending" as const, tone: "mint" },
            { initials: "KM", name: "Kai Martinez", year: "Senior · Neuroscience", interest: "Exploring cognitive imaging methods", status: "Matched" as const, tone: "peach" },
          ].map((student) => (
            <div className="request-row" key={student.name}>
              <span className={`person-avatar avatar-${student.tone}`}>{student.initials}</span>
              <div className="match-info"><strong>{student.name}</strong><span>{student.year}</span><small>{student.interest}</small></div>
              <div className="request-status"><StatusBadge status={student.status} /><button type="button" className="more-button" aria-label={`More options for ${student.name}`}>···</button></div>
            </div>
          ))}
          <div className="card-bottom-link"><Link href="#requests">Open all requests <ArrowRight size={15} /></Link></div>
        </Card>
      </section>

      <section id="hours" className="section-block">
        <SectionHeading title="Your week" description="Make room for the next great question." />
        <Card className="week-card">
          <div className="week-card-heading"><strong>Office hours</strong><Link href="/faculty/availability">Manage <ArrowRight size={14} /></Link></div>
          <div className="week-event"><span className="week-day">TUE<small>22</small></span><span className="week-event-mark" /><span className="week-event-copy"><strong>Student drop-in hours</strong><small>11:00 AM – 1:00 PM · North Hall</small></span><span className="event-count">4 spots</span></div>
          <div className="week-event"><span className="week-day">THU<small>24</small></span><span className="week-event-mark event-mark-blue" /><span className="week-event-copy"><strong>Research introductions</strong><small>2:00 PM – 3:30 PM · Online</small></span><span className="event-count">2 spots</span></div>
          <div className="profile-completion" id="profile"><div><span>Profile completeness</span><strong>82%</strong></div><span className="progress-track"><i /></span><small>Add your current projects to help students find you.</small></div>
        </Card>
      </section>
    </div>
  );
}

function AdminSections() {
  const reviews = [
    { initials: "PM", name: "Dr. Priya Mehta", area: "Environmental Science", submitted: "Today, 9:42 AM", status: "Needs review" as const, tone: "peach" },
    { initials: "JW", name: "Dr. James Wu", area: "Computer Science", submitted: "Yesterday", status: "Needs review" as const, tone: "lavender" },
    { initials: "SO", name: "Dr. Sarah Okafor", area: "Public Health", submitted: "Oct 18, 2025", status: "Approved" as const, tone: "mint" },
  ];

  return (
    <div className="dashboard-columns admin-columns">
      <section id="faculty" className="section-block">
        <SectionHeading
          title="Faculty profile review"
          description="Keep your institution’s directory accurate and welcoming."
          action={<Link className="subtle-link" href="#faculty">View queue <ArrowRight size={15} /></Link>}
        />
        <Card className="request-card admin-review-card">
          {reviews.map((review) => (
            <div className="request-row" key={review.name}>
              <span className={`person-avatar avatar-${review.tone}`}>{review.initials}</span>
              <div className="match-info"><strong>{review.name}</strong><span>{review.area}</span><small>Submitted {review.submitted}</small></div>
              <div className="request-status"><StatusBadge status={review.status} />{review.status === "Needs review" && <button type="button" className="review-button"><Check size={14} /> Review</button>}</div>
            </div>
          ))}
          <div className="card-bottom-link"><Link href="#faculty">Go to faculty directory <ArrowRight size={15} /></Link></div>
        </Card>
      </section>

      <section id="students" className="section-block">
        <SectionHeading title="Community pulse" description="A quick look at this semester’s activity." />
        <Card className="pulse-card">
          <div className="pulse-top"><div><span className="pulse-label">Successful connections</span><strong>327</strong></div><span className="pulse-trend"><ArrowUpRight size={14} /> 18.6%</span></div>
          <div className="chart-bars" aria-label="Connection trend from May to October">
            {[36, 48, 41, 58, 52, 72, 65, 87, 72, 100, 82, 94].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
          </div>
          <div className="chart-labels"><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span></div>
          <div className="pulse-divider" />
          <div className="pulse-summary"><span><i className="legend-dot legend-violet" /> Student initiated</span><strong>214</strong></div>
          <div className="pulse-summary"><span><i className="legend-dot legend-green" /> Faculty initiated</span><strong>113</strong></div>
        </Card>
      </section>
      <span id="reports" className="anchor-target" />
    </div>
  );
}

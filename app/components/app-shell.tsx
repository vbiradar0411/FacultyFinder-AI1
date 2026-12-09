import Link from "next/link";
import {
  Bell,
  BookOpenCheck,
  CalendarDays,
  Clock3,
  CircleHelp,
  ClipboardCheck,
  LayoutDashboard,
  Search,
  Settings,
  Users,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import type { DashboardRole } from "./dashboard-page";

const roleDetails = {
  student: {
    name: "Student",
    label: "Student workspace",
    initials: "JD",
    person: "Jordan Davis",
    items: [
      { label: "Overview", href: "/student", icon: LayoutDashboard },
      { label: "Faculty directory", href: "/student/search", icon: Search },
      { label: "My shortlist", href: "/student#shortlist", icon: BookOpenCheck },
      { label: "Meetings", href: "/student#meetings", icon: CalendarDays },
    ],
  },
  faculty: {
    name: "Faculty",
    label: "Faculty workspace",
    initials: "EC",
    person: "Dr. Elaine Chen",
    items: [
      { label: "Overview", href: "/faculty", icon: LayoutDashboard },
      { label: "Student requests", href: "/faculty#requests", icon: ClipboardCheck },
      { label: "Office hours", href: "/faculty#hours", icon: CalendarDays },
      { label: "Availability", href: "/faculty/availability", icon: Clock3 },
      { label: "My profile", href: "/faculty/profile", icon: UserRound },
    ],
  },
  admin: {
    name: "Admin",
    label: "Institution workspace",
    initials: "AM",
    person: "Alex Morgan",
    items: [
      { label: "Overview", href: "/admin", icon: LayoutDashboard },
      { label: "Faculty review", href: "/admin#faculty", icon: ClipboardCheck },
      { label: "Students", href: "/admin#students", icon: Users },
      { label: "Reports", href: "/admin#reports", icon: BookOpenCheck },
    ],
  },
} satisfies Record<DashboardRole, {
  name: string;
  label: string;
  initials: string;
  person: string;
  items: { label: string; href: string; icon: typeof LayoutDashboard }[];
}>;

export function AppShell({
  children,
  role,
  activeItem = "Overview",
}: {
  children: ReactNode;
  role: DashboardRole;
  activeItem?: string;
}) {
  const details = roleDetails[role];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand sidebar-brand" href="/" aria-label="FacultyFinder home">
          <span className="brand-mark"><Users size={19} strokeWidth={2.2} /></span>
          <span>facultyfinder<span className="brand-ai">.ai</span></span>
        </Link>
        <p className="workspace-label">{details.label}</p>
        <nav className="side-nav" aria-label="Main navigation">
          {details.items.map(({ label, href, icon: Icon }) => (
            <Link
              className={`nav-link${label === activeItem ? " nav-link-active" : ""}`}
              href={href}
              key={label}
              aria-current={label === activeItem ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {role === "faculty" && label === "Student requests" && <span className="nav-count">3</span>}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-plan">
            <span className="plan-icon"><CircleHelp size={17} /></span>
            <div><strong>Need a hand?</strong><span>Visit the help center</span></div>
          </div>
          <Link className="nav-link" href="/">
            <Settings size={18} strokeWidth={1.8} /><span>Switch workspace</span>
          </Link>
          <div className="sidebar-profile">
            <span className="user-avatar">{details.initials}</span>
            <span className="profile-copy"><strong>{details.person}</strong><small>{details.name} account</small></span>
            <span className="profile-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Users size={18} /></span> facultyfinder<span className="brand-ai">.ai</span></div>
          <label className="global-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" placeholder="Search people, research, or topics..." aria-label="Search FacultyFinder" />
            <kbd>⌘ K</kbd>
          </label>
          <div className="topbar-actions">
            <button type="button" className="icon-button" aria-label="Notifications">
              <Bell size={19} /><span className="notification-dot" />
            </button>
            <span className="topbar-divider" />
            <span className="user-avatar topbar-avatar">{details.initials}</span>
          </div>
        </header>
        <div className="mobile-nav" aria-label="Mobile navigation">
          {details.items.map(({ label, href, icon: Icon }) => (
            <Link className={label === activeItem ? "mobile-nav-active" : ""} href={href} key={label}>
              <Icon size={17} /><span>{label}</span>
            </Link>
          ))}
        </div>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}

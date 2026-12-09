import { AppShell } from "../../components/app-shell";
import { FacultyProfileView } from "../../components/faculty-profile-view";
import { facultyDirectory } from "../../server/faculty-directory";

function getCurrentFaculty() {
  const profile = facultyDirectory.find((faculty) => faculty.id === "elaine-chen");
  if (!profile) {
    throw new Error("The current faculty profile is missing from the directory.");
  }
  return profile;
}

export default function MyFacultyProfilePage() {
  return (
    <AppShell role="faculty" activeItem="My profile">
      <FacultyProfileView
        initialProfile={getCurrentFaculty()}
        showManageLink
        backHref="/faculty"
        backLabel="Back to faculty workspace"
      />
    </AppShell>
  );
}

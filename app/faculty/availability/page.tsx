import { AvailabilityEditor } from "../../components/availability-editor";
import { facultyDirectory } from "../../server/faculty-directory";

function getCurrentFaculty() {
  const profile = facultyDirectory.find((faculty) => faculty.id === "elaine-chen");
  if (!profile) {
    throw new Error("The current faculty profile is missing from the directory.");
  }
  return profile;
}

export default function FacultyAvailabilityPage() {
  return <AvailabilityEditor initialProfile={getCurrentFaculty()} />;
}

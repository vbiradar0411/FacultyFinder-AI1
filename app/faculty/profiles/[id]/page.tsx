import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "../../../components/app-shell";
import { FacultyProfileView } from "../../../components/faculty-profile-view";
import { LoadingState } from "../../../components/ui";
import { facultyDirectory } from "../../../server/faculty-directory";

export function generateStaticParams() {
  return facultyDirectory.map(({ id }) => ({ id }));
}

export default function FacultyProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell role="student" activeItem="Faculty directory">
      <Suspense fallback={<div className="profile-route-loading"><LoadingState label="Loading faculty profile…" /></div>}>
        <FacultyProfileDetails params={params} />
      </Suspense>
    </AppShell>
  );
}

async function FacultyProfileDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = facultyDirectory.find((faculty) => faculty.id === id);
  if (!profile) notFound();

  return <FacultyProfileView initialProfile={profile} />;
}

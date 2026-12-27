import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import StatusControls from "./StatusControls";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") redirect("/admin/login");

  const { data: application, error } = await supabase
    .from("applications")
    .select("*,students(*),courses(*)")
    .eq("id", id)
    .single();

  const { data: history } = await supabase
    .from("application_status_history")
    .select("id,from_status,to_status,note,changed_at")
    .eq("application_id", id)
    .order("changed_at", { ascending: true });

  if (error || !application) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-12">
        <Link href="/admin/dashboard" className="text-blue-600">← Back to dashboard</Link>
        <p className="mt-6 text-red-700">Application not found.</p>
      </main>
    );
  }

  const student = Array.isArray(application.students)
    ? application.students[0]
    : application.students;
  const course = Array.isArray(application.courses)
    ? application.courses[0]
    : application.courses;
  const applicationData =
    typeof application.application_data === "object" &&
    application.application_data !== null
      ? application.application_data
      : {};

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/admin/dashboard" className="text-blue-600">← Back to dashboard</Link>
      <h1 className="mt-6 text-3xl font-bold">{application.application_number}</h1>
      <p className="mt-2 text-slate-600">Status: {application.status.replaceAll("_", " ")}</p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Section title="Student">
            <p>{student?.full_name}</p>
            <p>{student?.email}</p>
            <p>{student?.phone || "No phone provided"}</p>
          </Section>
          <Section title="Course">
            <p>{course?.name} ({course?.code})</p>
            <p>{course?.currency} {course?.fee_amount}</p>
          </Section>
          <Section title="Application data">
            {Object.entries(applicationData).map(([key, value]) => (
              <p key={key}>
                <strong className="capitalize">{key.replaceAll("_", " ")}:</strong>{" "}
                {value === null || value === "" ? "—" : String(value)}
              </p>
            ))}
          </Section>
          <Section title="Status history">
            {(history ?? []).length === 0 ? (
              <p className="text-slate-600">No history.</p>
            ) : (
              <ol className="space-y-3">
                {(history ?? []).map((item) => (
                  <li key={item.id} className="border-l-2 border-blue-300 pl-4">
                    <p>
                      {item.from_status ? `${item.from_status} → ` : ""}
                      {item.to_status}
                    </p>
                    {item.note && <p className="text-sm text-slate-600">{item.note}</p>}
                    <p className="text-xs text-slate-500">
                      {new Date(item.changed_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>
        <StatusControls applicationId={application.id} status={application.status} />
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <div className="space-y-2 text-sm text-slate-700">{children}</div>
    </section>
  );
}

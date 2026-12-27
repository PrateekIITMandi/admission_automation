import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SearchParams = Promise<{ q?: string; status?: string }>;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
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

  const { data: applications, error } = await supabase
    .from("applications")
    .select("id,application_number,status,submitted_at,students(full_name,email),courses(name)")
    .order("submitted_at", { ascending: false });

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="text-3xl font-bold">Admin dashboard</h1>
        <p role="alert" className="mt-6 text-red-700">
          Applications could not be loaded: {error.message}
        </p>
      </main>
    );
  }

  const all = applications ?? [];
  const query = (params.q ?? "").toLowerCase();
  const statusFilter = params.status ?? "";
  const filtered = all.filter((application) => {
    const student = Array.isArray(application.students)
      ? application.students[0]
      : application.students;
    const matchesQuery =
      !query ||
      application.application_number.toLowerCase().includes(query) ||
      student?.full_name?.toLowerCase().includes(query) ||
      student?.email?.toLowerCase().includes(query);
    const matchesStatus = !statusFilter || application.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const statuses = [
    "submitted",
    "under_review",
    "need_information",
    "shortlisted",
    "accepted",
    "rejected",
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-950">Admin dashboard</h1>
        <form action="/auth/sign-out" method="post">
          <button className="rounded-md border px-4 py-2 text-sm">Sign out</button>
        </form>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total applications" value={all.length} />
        {statuses.map((status) => (
          <Stat
            key={status}
            label={status.replaceAll("_", " ")}
            value={all.filter((application) => application.status === status).length}
          />
        ))}
      </section>

      <form className="mt-10 flex flex-wrap gap-3" method="get">
        <input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Search name, email or number"
          className="min-w-64 rounded-md border px-3 py-2"
        />
        <select name="status" defaultValue={statusFilter} className="rounded-md border px-3 py-2">
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
          ))}
        </select>
        <button className="rounded-md bg-blue-600 px-4 py-2 text-white">Apply</button>
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-3">Application</th>
              <th className="p-3">Student</th>
              <th className="p-3">Course</th>
              <th className="p-3">Status</th>
              <th className="p-3">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((application) => {
              const student = Array.isArray(application.students)
                ? application.students[0]
                : application.students;
              const course = Array.isArray(application.courses)
                ? application.courses[0]
                : application.courses;
              return (
                <tr key={application.id} className="border-b">
                  <td className="p-3">
                    <Link className="font-medium text-blue-600" href={`/admin/applications/${application.id}`}>
                      {application.application_number}
                    </Link>
                  </td>
                  <td className="p-3">{student?.full_name}<br />{student?.email}</td>
                  <td className="p-3">{course?.name}</td>
                  <td className="p-3">{application.status.replaceAll("_", " ")}</td>
                  <td className="p-3">{new Date(application.submitted_at).toLocaleDateString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-6 text-slate-600">No applications match.</p>}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border p-5">
      <p className="text-sm text-slate-500 capitalize">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}

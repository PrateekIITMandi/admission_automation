import { createClient } from "@supabase/supabase-js";
import ApplicationForm from "@/components/ApplicationForm";

export const dynamic = "force-dynamic";

export default async function ApplicationPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-bold text-slate-950">Student application</h1>
        <p className="mt-4 text-red-700">Application service configuration is missing.</p>
      </main>
    );
  }

  const supabase = createClient(url, key);
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id,code,name,fee_amount,currency")
    .eq("is_active", true)
    .order("name");

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-bold text-slate-950">Student application</h1>
      <p className="mt-3 text-slate-600">
        Complete the form below. Fields marked * are required.
      </p>
      {error ? (
        <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-700">
          Active courses could not be loaded.
        </p>
      ) : (
        <div className="mt-8">
          <ApplicationForm courses={courses ?? []} />
        </div>
      )}
    </main>
  );
}

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const steps = [
  {
    number: "01",
    title: "Explore courses",
    description: "Find a course that matches your goals and learning interests.",
  },
  {
    number: "02",
    title: "Apply online",
    description: "Complete the student application with your academic details.",
  },
  {
    number: "03",
    title: "Receive updates",
    description: "Stay informed about your application and next steps.",
  },
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let courses:
    | {
        id: string;
        code: string;
        name: string;
        fee_amount: number;
        currency: string;
      }[]
    | null = null;

  if (url && key) {
    const supabase = createClient(url, key);
    const { data } = await supabase
      .from("courses")
      .select("id,code,name,fee_amount,currency")
      .eq("is_active", true)
      .order("name");
    courses = data;
  }

  return (
    <main>
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(59,130,246,0.28),_transparent_38%)]" />
        <div className="relative mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.24em] text-blue-300">
            Admissions 2026
          </p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            Start your learning journey with COURSES-X.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Explore courses, submit your application, and follow a clear path
            toward enrollment.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/apply"
              className="rounded-md bg-blue-500 px-5 py-3 font-semibold text-white hover:bg-blue-400"
            >
              Apply now
            </Link>
            <a
              href="#how-it-works"
              className="rounded-md border border-slate-600 px-5 py-3 font-semibold text-white hover:border-slate-400"
            >
              How it works
            </a>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
          Simple process
        </p>
        <h2 className="mt-3 text-3xl font-bold text-slate-950">
          From application to enrollment
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.number}
              className="rounded-xl border border-slate-200 p-6"
            >
              <span className="text-sm font-bold text-blue-600">
                {step.number}
              </span>
              <h3 className="mt-4 text-xl font-semibold text-slate-950">
                {step.title}
              </h3>
              <p className="mt-3 leading-7 text-slate-600">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Available courses
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-950">
            Choose where to begin
          </h2>
          {courses && courses.length > 0 ? (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {courses.map((course) => (
                <article key={course.id} className="rounded-xl border border-slate-200 bg-white p-6">
                  <p className="text-sm font-semibold text-blue-600">{course.code}</p>
                  <h3 className="mt-3 text-xl font-semibold text-slate-950">{course.name}</h3>
                  <p className="mt-3 text-slate-600">
                    {course.currency} {course.fee_amount}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-slate-600">
              Course information is currently unavailable.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

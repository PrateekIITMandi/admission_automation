import Link from "next/link";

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

export default function HomePage() {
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
    </main>
  );
}

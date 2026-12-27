"use client";

import { FormEvent, useState } from "react";

type Course = {
  id: string;
  code: string;
  name: string;
  fee_amount: number;
  currency: string;
};

type Props = {
  courses: Course[];
};

const inputClass =
  "mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500";

export default function ApplicationForm({ courses }: Props) {
  const [error, setError] = useState("");
  const [applicationNumber, setApplicationNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setApplicationNumber("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    const email = String(payload.email ?? "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (String(payload.motivation ?? "").trim().length < 20) {
      setError("Motivation must be at least 20 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        applicationNumber?: string;
        error?: string;
      };

      if (!response.ok) {
        setError(result.error ?? "Application could not be submitted.");
        return;
      }

      setApplicationNumber(result.applicationNumber ?? "");
      form.reset();
    } catch {
      setError("Unable to contact the application service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {applicationNumber && (
        <div role="status" className="rounded-md border border-green-200 bg-green-50 p-4 text-green-800">
          Application submitted successfully. Your application number is{" "}
          <strong>{applicationNumber}</strong>.
        </div>
      )}

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-xl font-semibold text-slate-950">
          Personal information
        </legend>
        <label>
          Full name *
          <input name="fullName" required maxLength={120} className={inputClass} />
        </label>
        <label>
          Email *
          <input name="email" type="email" required maxLength={254} className={inputClass} />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" className={inputClass} />
        </label>
        <label>
          City *
          <input name="city" required className={inputClass} />
        </label>
      </fieldset>

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-xl font-semibold text-slate-950">
          Academic information
        </legend>
        <label>
          College name *
          <input name="collegeName" required className={inputClass} />
        </label>
        <label>
          Education level *
          <input name="educationLevel" required className={inputClass} />
        </label>
        <label>
          Degree/branch *
          <input name="degreeBranch" required className={inputClass} />
        </label>
        <label>
          Current year *
          <input name="currentYear" type="number" min="1" max="10" required className={inputClass} />
        </label>
        <label>
          Graduation year *
          <input name="graduationYear" type="number" min="1950" max="2100" required className={inputClass} />
        </label>
        <label>
          Learning mode *
          <select name="learningMode" required defaultValue="" className={inputClass}>
            <option value="" disabled>Select mode</option>
            <option>Online</option>
            <option>Hybrid</option>
            <option>In-person</option>
          </select>
        </label>
        <label className="md:col-span-2">
          Motivation * (minimum 20 characters)
          <textarea name="motivation" required minLength={20} maxLength={2000} rows={5} className={inputClass} />
        </label>
        <label>
          LinkedIn URL
          <input name="linkedinUrl" type="url" className={inputClass} />
        </label>
        <label>
          GitHub URL
          <input name="githubUrl" type="url" className={inputClass} />
        </label>
      </fieldset>

      <fieldset>
        <legend className="mb-4 text-xl font-semibold text-slate-950">Course *</legend>
        {courses.length === 0 ? (
          <p className="text-slate-600">No active courses are currently available.</p>
        ) : (
          <div className="grid gap-3">
            {courses.map((course) => (
              <label key={course.id} className="flex cursor-pointer items-start gap-3 rounded-md border border-slate-300 p-4">
                <input name="courseId" type="radio" value={course.id} required className="mt-1" />
                <span>
                  <strong>{course.name}</strong>
                  <span className="block text-sm text-slate-600">
                    {course.code} · {course.currency} {course.fee_amount}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting || courses.length === 0}
        className="rounded-md bg-blue-600 px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}

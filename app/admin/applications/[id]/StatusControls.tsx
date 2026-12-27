"use client";

import { FormEvent, useState } from "react";

const allowedTargets: Record<string, string[]> = {
  submitted: ["under_review"],
  under_review: ["need_information", "shortlisted", "accepted", "rejected"],
  need_information: ["under_review"],
  shortlisted: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
};

export default function StatusControls({
  applicationId,
  status,
}: {
  applicationId: string;
  status: string;
}) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const targets = allowedTargets[status] ?? [];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    const response = await fetch("/api/admin/applications/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId,
        status: form.get("status"),
        note: form.get("note"),
      }),
    });
    const result = (await response.json()) as { error?: string; message?: string };

    if (!response.ok) {
      setError(result.error ?? "Status could not be changed.");
    } else {
      setMessage(result.message ?? "Status updated.");
      window.location.reload();
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border p-5">
      <h2 className="font-semibold">Change status</h2>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
      {targets.length === 0 ? (
        <p className="text-sm text-slate-600">No further status changes are available.</p>
      ) : (
        <>
          <select name="status" required className="w-full rounded-md border px-3 py-2">
            <option value="">Select new status</option>
            {targets.map((target) => (
              <option key={target} value={target}>{target.replaceAll("_", " ")}</option>
            ))}
          </select>
          <textarea
            name="note"
            rows={3}
            placeholder="Internal admin note"
            className="w-full rounded-md border px-3 py-2"
          />
          <button disabled={submitting} className="rounded-md bg-blue-600 px-4 py-2 text-white">
            {submitting ? "Updating..." : "Update status"}
          </button>
        </>
      )}
    </form>
  );
}

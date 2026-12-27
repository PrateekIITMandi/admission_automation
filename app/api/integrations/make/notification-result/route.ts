import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.MAKE_CALLBACK_SECRET;
  if (!secret || request.headers.get("x-rise-callback-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: {
    event_id?: unknown;
    status?: unknown;
    provider_message_id?: unknown;
    error_message?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (typeof body.event_id !== "string" || !body.event_id) {
    return NextResponse.json({ error: "event_id is required." }, { status: 400 });
  }
  if (body.status !== "sent" && body.status !== "failed") {
    return NextResponse.json({ error: "status must be sent or failed." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: log, error: lookupError } = await supabase
    .from("notification_logs")
    .select("status")
    .eq("event_id", body.event_id)
    .maybeSingle();

  if (lookupError) {
    console.error("Notification callback lookup failed", lookupError.message);
    return NextResponse.json({ error: "Lookup failed." }, { status: 500 });
  }
  if (!log) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (log.status === "sent" && body.status === "failed") {
    return NextResponse.json({ ok: true, unchanged: true });
  }

  const providerMessageId =
    typeof body.provider_message_id === "string" ? body.provider_message_id : null;
  const errorMessage = typeof body.error_message === "string" ? body.error_message : null;
  const update =
    body.status === "sent"
      ? {
          status: "sent",
          sent_at: new Date().toISOString(),
          provider_message_id: providerMessageId,
          error_message: null,
        }
      : {
          status: "failed",
          sent_at: null,
          provider_message_id: providerMessageId,
          error_message: errorMessage,
        };

  const { error: updateError } = await supabase
    .from("notification_logs")
    .update(update)
    .eq("event_id", body.event_id);

  if (updateError) {
    console.error("Notification callback update failed", updateError.message);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

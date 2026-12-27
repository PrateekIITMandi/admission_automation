import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getApplicationEventContext,
  logAndDispatchMakeEvent,
} from "@/lib/integrations/make";

export async function POST(request: Request) {
  let body: { applicationId?: string; status?: string; note?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.applicationId || !body.status) {
    return NextResponse.json(
      { error: "Application and status are required." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { data: existingApplication } = await supabase
    .from("applications")
    .select("status")
    .eq("id", body.applicationId)
    .single();
  const oldStatus = existingApplication?.status;

  const note = typeof body.note === "string" ? body.note.trim().slice(0, 2000) : null;
  const { error } = await supabase.rpc("change_application_status", {
    p_application_id: body.applicationId,
    p_to_status: body.status,
    p_note: note,
  });

  if (error) {
    if (error.message.includes("Not authorized")) {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    if (
      error.message.includes("Invalid status transition") ||
      error.message.includes("Invalid application status")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: error.message || "Status could not be changed." },
      { status: 400 },
    );
  }

  const context = await getApplicationEventContext(body.applicationId!);
  if (context && oldStatus) {
    const eventId = crypto.randomUUID();
    const payload = {
      event_id: eventId,
      event_type: "status_changed",
      application_id: context.applicationId,
      application_number: context.applicationNumber,
      recipient_email: context.recipientEmail,
      student_name: context.studentName,
      course_name: context.courseName,
      old_status: oldStatus,
      new_status: body.status,
    };
    await logAndDispatchMakeEvent(
      eventId,
      "status_changed",
      context.applicationId,
      context.recipientEmail,
      payload,
    );
  } else {
    console.error("Status changed but Make event context could not be loaded", body.applicationId);
  }

  return NextResponse.json({ message: "Status updated." });
}

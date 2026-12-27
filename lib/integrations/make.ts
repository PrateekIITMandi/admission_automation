import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type MakeEvent = Record<string, unknown>;

export type ApplicationEventContext = {
  applicationId: string;
  applicationNumber: string;
  recipientEmail: string;
  studentName: string;
  courseName: string;
};

export async function getApplicationEventContext(
  applicationId: string,
): Promise<ApplicationEventContext | null> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("applications")
    .select("application_number,students(full_name,email),courses(name)")
    .eq("id", applicationId)
    .single();

  if (error || !data) return null;

  const student = Array.isArray(data.students) ? data.students[0] : data.students;
  const course = Array.isArray(data.courses) ? data.courses[0] : data.courses;
  if (!student?.email || !student.full_name || !course?.name) return null;

  return {
    applicationId,
    applicationNumber: data.application_number,
    recipientEmail: student.email,
    studentName: student.full_name,
    courseName: course.name,
  };
}

export async function logAndDispatchMakeEvent(
  eventId: string,
  eventType: "application_submitted" | "status_changed",
  applicationId: string,
  recipientEmail: string,
  payload: MakeEvent,
) {
  const supabase = createSupabaseAdminClient();
  const { error: logError } = await supabase.from("notification_logs").upsert(
    {
      event_id: eventId,
      event_type: eventType,
      application_id: applicationId,
      recipient_email: recipientEmail,
      status: "pending",
      payload,
    },
    { onConflict: "event_id", ignoreDuplicates: true },
  );

  if (logError) {
    console.error("Unable to create Make notification log", logError.message);
    return { ok: false, error: "Notification log could not be created." };
  }

  const webhookUrl = process.env.MAKE_SCENARIO1_WEBHOOK_URL;
  const apiKey = process.env.MAKE_SHARED_SECRET;
  if (!webhookUrl || !apiKey) {
    await markNotificationFailed(eventId, "Make integration environment variables are missing.");
    return { ok: false, error: "Make integration is not configured." };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-make-apikey": apiKey,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      const responseText = (await response.text()).slice(0, 500);
      await markNotificationFailed(
        eventId,
        `Make webhook returned ${response.status}${responseText ? `: ${responseText}` : ""}`,
      );
      return { ok: false, error: "Make webhook dispatch failed." };
    }

    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown webhook error";
    await markNotificationFailed(eventId, message);
    console.error("Make webhook dispatch failed", message);
    return { ok: false, error: "Make webhook dispatch failed." };
  }
}

async function markNotificationFailed(eventId: string, errorMessage: string) {
  const supabase = createSupabaseAdminClient();
  await supabase
    .from("notification_logs")
    .update({
      status: "failed",
      error_message: errorMessage,
      sent_at: null,
    })
    .eq("event_id", eventId)
    .neq("status", "sent");
}

export async function retryMakeEvent(eventId: string) {
  const supabase = createSupabaseAdminClient();
  const { data: log, error } = await supabase
    .from("notification_logs")
    .select("event_id,event_type,application_id,recipient_email,payload,status")
    .eq("event_id", eventId)
    .maybeSingle();

  if (error || !log) return { ok: false, error: "Notification log not found." };
  if (log.status === "sent") return { ok: true, alreadySent: true };

  return dispatchMakePayload(log.event_id, log.payload as MakeEvent);
}

async function dispatchMakePayload(eventId: string, payload: MakeEvent) {
  const webhookUrl = process.env.MAKE_SCENARIO1_WEBHOOK_URL;
  const apiKey = process.env.MAKE_SHARED_SECRET;
  if (!webhookUrl || !apiKey) {
    await markNotificationFailed(eventId, "Make integration environment variables are missing.");
    return { ok: false, error: "Make integration is not configured." };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-make-apikey": apiKey,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      await markNotificationFailed(eventId, `Make webhook returned ${response.status}`);
      return { ok: false, error: "Make webhook dispatch failed." };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown webhook error";
    await markNotificationFailed(eventId, message);
    return { ok: false, error: "Make webhook dispatch failed." };
  }
}

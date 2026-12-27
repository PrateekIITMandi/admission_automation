import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { retryMakeEvent } from "@/lib/integrations/make";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { eventId } = await params;
  if (!eventId) return NextResponse.json({ error: "eventId is required." }, { status: 400 });

  const result = await retryMakeEvent(eventId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json({ ok: true, alreadySent: "alreadySent" in result ? result.alreadySent : false });
}

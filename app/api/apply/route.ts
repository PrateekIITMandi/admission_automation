import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getApplicationEventContext,
  logAndDispatchMakeEvent,
} from "@/lib/integrations/make";

type SubmissionBody = {
  fullName?: string;
  email?: string;
  phone?: string;
  courseId?: string;
  city?: string;
  collegeName?: string;
  educationLevel?: string;
  degreeBranch?: string;
  currentYear?: string;
  graduationYear?: string;
  learningMode?: string;
  motivation?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  website?: string;
};

const learningModes = ["Online", "Hybrid", "In-person"];

function clean(value: string | undefined) {
  return value?.trim() ?? "";
}

function isValidUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: SubmissionBody;
  try {
    body = (await request.json()) as SubmissionBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (clean(body.website)) {
    return NextResponse.json({ error: "Unable to submit application." }, { status: 400 });
  }

  const fullName = clean(body.fullName);
  const email = clean(body.email).toLowerCase();
  const phone = clean(body.phone);
  const courseId = clean(body.courseId);
  const city = clean(body.city);
  const collegeName = clean(body.collegeName);
  const educationLevel = clean(body.educationLevel);
  const degreeBranch = clean(body.degreeBranch);
  const currentYear = clean(body.currentYear);
  const graduationYear = clean(body.graduationYear);
  const learningMode = clean(body.learningMode);
  const motivation = clean(body.motivation);
  const linkedinUrl = clean(body.linkedinUrl);
  const githubUrl = clean(body.githubUrl);

  if (
    !fullName ||
    !email ||
    !courseId ||
    !city ||
    !collegeName ||
    !educationLevel ||
    !degreeBranch ||
    !currentYear ||
    !graduationYear ||
    !learningMode ||
    !motivation
  ) {
    return NextResponse.json(
      { error: "Please complete all required fields." },
      { status: 400 },
    );
  }

  if (fullName.length > 120 || email.length > 254) {
    return NextResponse.json({ error: "Name or email is too long." }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  if (!isValidUrl(linkedinUrl) || !isValidUrl(githubUrl)) {
    return NextResponse.json(
      { error: "LinkedIn and GitHub links must be valid HTTP or HTTPS URLs." },
      { status: 400 },
    );
  }

  if (!learningModes.includes(learningMode)) {
    return NextResponse.json({ error: "Select a valid learning mode." }, { status: 400 });
  }

  const currentYearNumber = Number(currentYear);
  const graduationYearNumber = Number(graduationYear);
  if (
    !Number.isInteger(currentYearNumber) ||
    currentYearNumber < 1 ||
    currentYearNumber > 10 ||
    !Number.isInteger(graduationYearNumber) ||
    graduationYearNumber < 1950 ||
    graduationYearNumber > 2100
  ) {
    return NextResponse.json(
      { error: "Enter valid current and graduation years." },
      { status: 400 },
    );
  }

  if (motivation.length < 20 || motivation.length > 2000) {
    return NextResponse.json(
      { error: "Motivation must be between 20 and 2000 characters." },
      { status: 400 },
    );
  }

  const supabase = createSupabaseAdminClient();

  const applicationData = {
    city,
    college_name: collegeName,
    education_level: educationLevel,
    degree_branch: degreeBranch,
    current_year: currentYearNumber,
    graduation_year: graduationYearNumber,
    learning_mode: learningMode,
    motivation,
    linkedin_url: linkedinUrl || null,
    github_url: githubUrl || null,
  };

  const submitted = await supabase.rpc("submit_application_with_reference", {
    p_full_name: fullName,
    p_email: email,
    p_phone: phone || null,
    p_course_id: courseId,
    p_application_data: applicationData,
  });

  if (submitted.error) {
    const message = submitted.error.message;
    if (message.toLowerCase().includes("application already exists")) {
      return NextResponse.json(
        { error: "An application already exists for this course and email." },
        { status: 409 },
      );
    }

    if (message.toLowerCase().includes("course is not available")) {
      return NextResponse.json(
        { error: "The selected course is unavailable." },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Application could not be submitted. Please try again." },
      { status: 500 },
    );
  }

  const submissionRows = Array.isArray(submitted.data)
    ? submitted.data
    : submitted.data
      ? [submitted.data]
      : [];
  const applicationNumber = submissionRows[0]?.application_number as
    | string
    | undefined;
  const applicationId = submissionRows[0]?.application_id as string | undefined;

  if (!applicationNumber || !applicationId) {
    return NextResponse.json(
      { error: "Application was saved but its reference number could not be retrieved." },
      { status: 500 },
    );
  }

  const context = await getApplicationEventContext(applicationId);
  if (context) {
    const eventId = crypto.randomUUID();
    const payload = {
      event_id: eventId,
      event_type: "application_submitted",
      application_id: context.applicationId,
      application_number: context.applicationNumber,
      recipient_email: context.recipientEmail,
      student_name: context.studentName,
      course_name: context.courseName,
    };
    await logAndDispatchMakeEvent(
      eventId,
      "application_submitted",
      context.applicationId,
      context.recipientEmail,
      payload,
    );
  } else {
    console.error("Application submitted but event context could not be loaded", applicationId);
  }

  return NextResponse.json({
    applicationNumber,
  });
}

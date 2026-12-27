# CoursesX Student Admission and Onboarding Automation

CoursesX is a Student Admission and Onboarding Automation system for managing the
journey from course discovery and application submission through administrative
review, payment tracking, and enrollment confirmation.

The project is designed for an internship/MVP environment and is built around
a public student application flow and a protected administrative workflow.

## Intended workflows

1. A student visits the public landing page and reviews active courses.
2. The student submits an application.
3. Next.js validates the request and saves the application through Supabase.
4. Supabase stores students, applications, courses, payments, status history,
   and notification records.
5. Next.js triggers Make.com for application and status notifications.
6. Make.com routes events to Gmail.
7. Make.com reports email delivery results through a protected Next.js callback.
8. Administrators review applications, change statuses, and manage payments.
9. Accepted applications receive a pending payment record based on a course fee
   snapshot.
10. A paid accepted application is treated as enrolled and can trigger an
    enrollment-confirmation email.

## Architecture

![CoursesX technical architecture](docs/images/technical-architecture.png)

The n8n concepts shown in the original reference architecture are implemented
with Make.com in this project.

## Component communication

![CoursesX component communication](docs/images/component-communication.png)

- **Student/Admin browser:** sends HTTPS requests to Next.js.
- **Next.js:** renders public/admin pages, validates requests, orchestrates
  server-side operations, and exposes protected API routes.
- **Supabase Auth:** authenticates administrators.
- **Supabase PostgreSQL:** is the source of truth for applications and related
  records.
- **Supabase RLS:** limits direct browser access according to roles and policies.
- **Next.js server:** uses server-only Supabase credentials for controlled
  privileged operations.
- **Make.com:** receives application/status events and scheduled reminder work
  from Next.js.
- **Gmail:** delivers notifications through Make.com.
- **GitHub:** stores source code, migrations, and documentation.
- **Vercel:** hosts the Next.js application and server-side environment.

Make.com must not independently decide admissions or payment status.

## Core application features

- Public course listing and student application form
- Supabase PostgreSQL application storage
- Atomic application submission and status-change operations
- Application-number generation
- Administrator login and protected routes
- Application dashboard, search, filters, and detail view
- Admission status management and append-only status history
- Internal administrative notes
- Manual payment status tracking
- Application confirmation, status, and enrollment notifications
- Scheduled payment reminders

## Status model

Application statuses:

- `submitted`
- `under_review`
- `need_information`
- `shortlisted`
- `accepted`
- `rejected`

Allowed transitions:

- `submitted` → `under_review`
- `under_review` → `need_information`, `shortlisted`, `accepted`, or `rejected`
- `need_information` → `under_review`
- `shortlisted` → `accepted` or `rejected`
- `rejected` is terminal

An application is considered enrolled when it is `accepted` and its associated
payment status is `paid`.

## Database model

Primary tables:

- `courses`
- `students`
- `applications`
- `payments`
- `application_status_history`
- `notification_logs`

Supporting admin-role data is stored in `admin_profiles`.

Applications belong to one student and one course. Students may apply to
different courses, but the MVP limits a student to one application per course.
Payments use a snapshot of the course fee and currency.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend/backend | Next.js App Router, TypeScript |
| Styling | Tailwind CSS |
| Database/auth/storage | Supabase PostgreSQL and Supabase Auth |
| Automation | Make.com |
| Email | Gmail |
| Source control | GitHub |
| Hosting | Vercel |

No payment gateway or document-storage implementation is included in the MVP.

## Make.com integration

Scenario 1 handles application and status emails:

- `application_submitted`
- `status_changed`
- `enrollment_confirmed`

Scenario 2 handles scheduled payment reminders.

Next.js creates notification log entries before dispatch, sends events to Make,
and receives protected callback updates for email delivery attempts. Make
webhook acceptance does not itself mean email delivery succeeded.

The callback endpoint is:

```text
POST /api/integrations/make/notification-result
```

It is authenticated with `x-coursesx-callback-secret`. The Make API-key header is
`x-make-apikey`.

## Repository structure

```text
app/
  admin/
  api/
  apply/
  auth/
components/
docs/
  images/
lib/
  integrations/
  supabase/
public/
supabase/
  migrations/
  seed.sql
```

## Local setup

Prerequisites:

- Node.js 20 or newer
- npm
- A Supabase project
- Make.com and Gmail credentials when integration testing

Install dependencies:

```bash
npm install
```

Copy the environment template:

```bash
cp .env.local.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.local.example .env.local
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

Browser-safe variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Server-only variables:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `MAKE_SCENARIO1_WEBHOOK_URL`
- `MAKE_SHARED_SECRET`
- `MAKE_CALLBACK_SECRET`

Environment-specific Make reminder variables may be added for later milestones.

Never commit secrets or expose Supabase service-role keys, Make secrets,
callback secrets, or Gmail credentials to browser code or GitHub.

## Supabase setup

Apply the ordered SQL migrations in [supabase/migrations](supabase/migrations)
through the Supabase Dashboard SQL Editor. The repository also contains
`supabase/seed.sql` for development sample courses.

The initial administrator is created in Supabase Auth and linked to
`admin_profiles` through a trusted SQL Editor operation.

## Available checks

```bash
npm run lint
npm run build
```

## Security considerations

- Anonymous users receive only the public course access intended for them.
- Sensitive tables require RLS and/or server-side privileged operations.
- Admin actions verify authenticated identity and admin profile membership.
- Status transitions and application creation use PostgreSQL functions/RPCs.
- Secrets remain in server environment variables.
- Notification and callback requests are authenticated and logged.
- Email delivery is not claimed to be exactly-once.

## Limitations

- Make/Gmail delivery can fail, retry, or become ambiguous.
- This MVP uses manual payment verification.
- The public flow does not include student accounts or applicant dashboards.
- Document uploads and Supabase Storage are outside this scope.
- AI admission decisions and payment gateways are not implemented.

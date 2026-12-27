# Supabase Milestone 2 setup

Run migrations manually in the Supabase Dashboard **SQL Editor**.

## 1. Open the project

In Supabase:

1. Open **Project Settings → API**.
2. Copy the project URL.
3. Copy the publishable/anonymous key for browser use.
4. Copy the service-role key for server use only.
5. Open **SQL Editor**.

Do not put the service-role key in a browser variable, GitHub, Make, or this
repository.

## 2. Run migrations in this exact order

1. `migrations/001_core_schema.sql`
2. `migrations/002_triggers.sql`
3. `migrations/003_functions.sql`
4. `migrations/004_rls_grants.sql`
5. `migrations/005_submit_application_reference.sql` for Milestone 3

Open each file locally, paste its complete contents into the SQL Editor, and
run it once. Do not skip 002: 003 and 004 depend on the helper and RPC objects.

If a migration fails, stop and fix the reported SQL/object conflict before
running later migrations.

## 3. Initial administrator setup

1. In Supabase, open **Authentication → Users**.
2. Create the initial admin account. For a first project, email/password is
   sufficient.
3. Copy the user's UUID.
4. In SQL Editor, run:

```sql
insert into public.admin_profiles (user_id, role)
values ('<auth-user-uuid>', 'admin')
on conflict (user_id) do update set role = 'admin';
```

This bootstrap must be done by a trusted Supabase project/database administrator.
Normal application users and SQL policies should not be able to grant
themselves admin privileges.

After one trusted admin exists, `public.manage_admin(uuid, boolean)` can be
used by authenticated admins. Removing one's own role is rejected.

## 4. Local Next.js environment

Copy `.env.local.example` to `.env.local` and set:

```text
NEXT_PUBLIC_SUPABASE_URL=<project URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anonymous/publishable key>
SUPABASE_URL=<project URL>
SUPABASE_SERVICE_ROLE_KEY=<service-role key>
```

## 5. Migration verification

### Schema and constraints

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'courses',
    'students',
    'applications',
    'payments',
    'application_status_history',
    'notification_logs',
    'admin_profiles'
  )
order by table_name;

select enumlabel
from pg_enum
where enumtypid = 'public.application_status'::regtype
order by enumsortorder;

select enumlabel
from pg_enum
where enumtypid = 'public.payment_status'::regtype
order by enumsortorder;
```

Expected: the six requested application tables plus `admin_profiles`, application
statuses, and only `pending`/`paid` payment statuses.

### Anonymous course access

Use an anonymous Supabase request or SQL role test. Anonymous users should read
active courses and receive no rows for inactive courses:

```sql
set role anon;
select * from public.courses;
reset role;
```

Anonymous users should receive permission denied for sensitive tables:

```sql
set role anon;
select * from public.students;
reset role;
```

Do not rely on `set role` as the only API test; Dashboard role behavior and RLS
should also be tested through Supabase REST.

### Function privileges

```sql
select routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name in (
    'is_admin',
    'submit_application',
    'change_application_status',
    'mark_payment_paid',
    'manage_admin'
  )
order by routine_name, grantee;
```

Expected:

- `is_admin`: `authenticated`
- `change_application_status`, `mark_payment_paid`, `manage_admin`: `authenticated`
- `submit_application`: `service_role`
- Public/anonymous grants should not appear.

### Status transition test

Create a test course and application directly in SQL or with a temporary trusted
setup script. Then sign in as an admin and call:

```sql
select * from public.change_application_status(
  '<application-id>',
  'under_review',
  'Initial review'
);
```

Run an invalid transition, such as `submitted` directly to `accepted`, and
confirm it raises `Invalid status transition`. Confirm one application row and
one corresponding history row are changed/inserted.

### Atomic application submission test

Submit through a server environment with the service-role key and
`submit_application`. Confirm:

- a first submission creates a student, application, and initial history record;
- the same email for another course reuses the student;
- a second application for the same student/course fails;
- the application number is unique and sequence-based.

### Payment test

Change an application to `accepted` and confirm a pending payment is created
with a snapshot of the course fee/currency.

Call `mark_payment_paid` for a pending payment:

- for an accepted application, it succeeds and returns `true` on transition to paid;
- a repeated call returns `false`;
- a pending payment belonging to a non-accepted application raises an exception.

### Append-only history test

Authenticated admins should be able to select history but have no table
update/delete privileges or policies. Direct update/delete attempts should fail.

## Permission model

- Anonymous: active-course reads only.
- Authenticated non-admin: no direct sensitive-table access in normal RLS.
- Authenticated admin: necessary dashboard reads and RPC execution.
- Service role: public application submission RPC only in this milestone.
- Status history: viewable only, with changes made through database RPCs.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'application_status'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.application_status as enum (
      'submitted',
      'under_review',
      'need_information',
      'shortlisted',
      'accepted',
      'rejected'
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'payment_status'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.payment_status as enum ('pending', 'paid');
  end if;
end $$;

create sequence if not exists public.application_number_seq;

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  fee_amount numeric(12,2) not null check (fee_amount >= 0),
  currency text not null default 'INR',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_email_normalized
    check (btrim(email) = email and email = lower(email))
);

create unique index students_email_lower_idx
  on public.students (lower(email));

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  application_number text not null unique,
  student_id uuid not null references public.students(id),
  course_id uuid not null references public.courses(id),
  status public.application_status not null default 'submitted',
  application_data jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_one_per_student_course unique (student_id, course_id),
  constraint application_data_object
    check (jsonb_typeof(application_data) = 'object')
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id),
  fee_amount numeric(12,2) not null check (fee_amount >= 0),
  currency text not null,
  status public.payment_status not null default 'pending',
  payment_reference text,
  due_date date,
  paid_at timestamptz,
  last_reminder_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_paid_at_consistency
    check (
      (status = 'paid' and paid_at is not null)
      or (status = 'pending' and paid_at is null)
    )
);

create table public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id),
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references auth.users(id),
  note text,
  changed_at timestamptz not null default now()
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_type text not null,
  application_id uuid references public.applications(id),
  payment_id uuid references public.payments(id),
  recipient_email text not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  provider_message_id text,
  error_message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

create index applications_course_idx on public.applications(course_id);
create index applications_status_idx on public.applications(status);
create index applications_submitted_idx on public.applications(submitted_at desc);
create index payments_status_due_idx on public.payments(status, due_date);
create index status_history_application_idx
  on public.application_status_history(application_id, changed_at desc);
create index notification_logs_application_idx
  on public.notification_logs(application_id);
create index notification_logs_payment_idx
  on public.notification_logs(payment_id);

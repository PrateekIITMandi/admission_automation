create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.submit_application(
  p_full_name text,
  p_email text,
  p_phone text,
  p_course_id uuid,
  p_application_data jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_student_id uuid;
  v_application_id uuid;
  v_application_number text;
begin
  v_email := lower(btrim(coalesce(p_email, '')));

  if v_email = '' then
    raise exception 'Email is required';
  end if;

  if p_full_name is null or btrim(p_full_name) = '' then
    raise exception 'Full name is required';
  end if;

  if p_application_data is not null
    and jsonb_typeof(p_application_data) <> 'object'
  then
    raise exception 'Application data must be a JSON object';
  end if;

  if not exists (
    select 1
    from public.courses
    where id = p_course_id and is_active = true
  ) then
    raise exception 'Course is not available';
  end if;

  select s.id
  into v_student_id
  from public.students s
  where lower(s.email) = v_email;

  if v_student_id is null then
    insert into public.students(full_name, email, phone)
    values (
      btrim(p_full_name),
      v_email,
      nullif(btrim(coalesce(p_phone, '')), '')
    )
    on conflict ((lower(email))) do nothing;

    select s.id
    into v_student_id
    from public.students s
    where lower(s.email) = v_email;
  end if;

  if v_student_id is null then
    raise exception 'Unable to create or find student';
  end if;

  if exists (
    select 1
    from public.applications a
    where a.student_id = v_student_id and a.course_id = p_course_id
  ) then
    raise exception 'Application already exists';
  end if;

  v_application_number :=
    'RISE-' || extract(year from now())::text || '-' ||
    lpad(nextval('public.application_number_seq')::text, 6, '0');

  insert into public.applications (
    application_number,
    student_id,
    course_id,
    status,
    application_data
  )
  values (
    v_application_number,
    v_student_id,
    p_course_id,
    'submitted',
    coalesce(p_application_data, '{}'::jsonb)
  )
  returning id into v_application_id;

  insert into public.application_status_history (
    application_id,
    from_status,
    to_status,
    changed_by,
    note
  )
  values (
    v_application_id,
    null,
    'submitted',
    null,
    'Application submitted'
  );

  return v_application_id;
end;
$$;

revoke execute on function public.submit_application(text, text, text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.submit_application(text, text, text, uuid, jsonb)
  to service_role;

create or replace function public.change_application_status(
  p_application_id uuid,
  p_to_status text,
  p_note text default null
)
returns table(application_id uuid, payment_created boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.application_status;
  v_new public.application_status;
  v_allowed boolean := false;
  v_payment_created boolean := false;
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  begin
    v_new := p_to_status::public.application_status;
  exception
    when invalid_text_representation then
      raise exception 'Invalid application status';
  end;

  select a.status
  into v_old
  from public.applications a
  where a.id = p_application_id
  for update;

  if v_old is null then
    raise exception 'Application not found';
  end if;

  v_allowed :=
    (v_old = 'submitted' and v_new = 'under_review')
    or (v_old = 'under_review' and v_new in (
      'need_information', 'shortlisted', 'accepted', 'rejected'
    ))
    or (v_old = 'need_information' and v_new = 'under_review')
    or (v_old = 'shortlisted' and v_new in ('accepted', 'rejected'));

  if not v_allowed then
    raise exception 'Invalid status transition';
  end if;

  update public.applications
  set status = v_new
  where id = p_application_id;

  insert into public.application_status_history (
    application_id,
    from_status,
    to_status,
    changed_by,
    note
  )
  values (
    p_application_id,
    v_old,
    v_new,
    auth.uid(),
    p_note
  );

  if v_new = 'accepted' and not exists (
    select 1
    from public.payments p
    where p.application_id = p_application_id
  ) then
    insert into public.payments (
      application_id,
      fee_amount,
      currency,
      status,
      due_date
    )
    select
      a.id,
      c.fee_amount,
      c.currency,
      'pending',
      null
    from public.applications a
    join public.courses c on c.id = a.course_id
    where a.id = p_application_id;

    v_payment_created := true;
  end if;

  return query
  select p_application_id, v_payment_created;
end;
$$;

revoke execute on function public.change_application_status(uuid, text, text)
  from public, anon;
grant execute on function public.change_application_status(uuid, text, text)
  to authenticated;

create or replace function public.mark_payment_paid(
  p_payment_id uuid,
  p_payment_reference text default null
)
returns table(application_id uuid, enrollment_confirmed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_application_id uuid;
  v_application_status public.application_status;
  v_previous_status public.payment_status;
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  select p.application_id, p.status
  into v_application_id, v_previous_status
  from public.payments p
  where p.id = p_payment_id
  for update;

  if v_application_id is null then
    raise exception 'Payment not found';
  end if;

  select a.status
  into v_application_status
  from public.applications a
  where a.id = v_application_id;

  if v_application_status <> 'accepted' then
    raise exception 'Payment can only be paid for an accepted application';
  end if;

  update public.payments
  set
    status = 'paid',
    paid_at = coalesce(paid_at, now()),
    payment_reference = coalesce(p_payment_reference, payment_reference)
  where id = p_payment_id;

  return query
  select v_application_id, (v_previous_status = 'pending');
end;
$$;

revoke execute on function public.mark_payment_paid(uuid, text)
  from public, anon;
grant execute on function public.mark_payment_paid(uuid, text)
  to authenticated;

create or replace function public.manage_admin(
  p_user_id uuid,
  p_is_admin boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  if p_user_id = auth.uid() and p_is_admin = false then
    raise exception 'An administrator cannot remove their own admin role';
  end if;

  if p_is_admin then
    insert into public.admin_profiles(user_id, role)
    values (p_user_id, 'admin')
    on conflict (user_id) do update set role = 'admin';
  else
    delete from public.admin_profiles
    where user_id = p_user_id;
  end if;
end;
$$;

revoke execute on function public.manage_admin(uuid, boolean) from public, anon;
grant execute on function public.manage_admin(uuid, boolean) to authenticated;

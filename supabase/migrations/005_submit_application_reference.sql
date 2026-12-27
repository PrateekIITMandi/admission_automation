-- Submission RPC wrapper for server-side submission.
-- Returns the application UUID and human-readable number in one RPC call,
-- avoiding direct privileged table reads from Next.js.

create or replace function public.submit_application_with_reference(
  p_full_name text,
  p_email text,
  p_phone text,
  p_course_id uuid,
  p_application_data jsonb
)
returns table(application_id uuid, application_number text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_application_id uuid;
  v_application_number text;
begin
  v_application_id := public.submit_application(
    p_full_name,
    p_email,
    p_phone,
    p_course_id,
    p_application_data
  );

  select a.application_number
  into v_application_number
  from public.applications a
  where a.id = v_application_id;

  return query
  select v_application_id, v_application_number;
end;
$$;

revoke execute on function public.submit_application_with_reference(
  text,
  text,
  text,
  uuid,
  jsonb
) from public, anon, authenticated;

grant execute on function public.submit_application_with_reference(
  text,
  text,
  text,
  uuid,
  jsonb
) to service_role;

alter table public.courses enable row level security;
alter table public.students enable row level security;
alter table public.applications enable row level security;
alter table public.payments enable row level security;
alter table public.application_status_history enable row level security;
alter table public.notification_logs enable row level security;
alter table public.admin_profiles enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on public.courses to anon;
create policy "anon read active courses"
on public.courses
for select
to anon
using (is_active = true);

grant select on public.courses to authenticated;

create policy "admins manage courses"
on public.courses
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins manage students"
on public.students
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins manage applications"
on public.applications
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins manage payments"
on public.payments
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins read status history"
on public.application_status_history
for select
to authenticated
using (public.is_admin());

create policy "admins read notification logs"
on public.notification_logs
for select
to authenticated
using (public.is_admin());

create policy "users read own admin profile"
on public.admin_profiles
for select
to authenticated
using (user_id = auth.uid());

grant select, insert, update, delete on public.courses to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.applications to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
grant select on public.application_status_history to authenticated;
grant select on public.notification_logs to authenticated;
grant select on public.admin_profiles to authenticated;

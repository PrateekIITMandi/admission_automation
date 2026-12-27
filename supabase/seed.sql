-- Dummy courses for local development and Supabase Dashboard testing.
-- Run after supabase/migrations/001_core_schema.sql.

insert into public.courses (
  code,
  name,
  fee_amount,
  currency,
  is_active
)
values
  ('RISE-FSD-26', 'Full Stack Web Development', 49999.00, 'INR', true),
  ('RISE-DSA-26', 'Data Science and Analytics', 54999.00, 'INR', true),
  ('RISE-CYB-26', 'Cybersecurity Fundamentals', 44999.00, 'INR', true),
  ('RISE-UIX-26', 'UI/UX Design and Prototyping', 39999.00, 'INR', true),
  ('RISE-PYT-26', 'Python Programming and Automation', 29999.00, 'INR', false)
on conflict (code) do update
set
  name = excluded.name,
  fee_amount = excluded.fee_amount,
  currency = excluded.currency,
  is_active = excluded.is_active;

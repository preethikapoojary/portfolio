-- Link certificates optionally to an experience entry by slug
alter table public.certificates
  add column if not exists experience_slug text default '';

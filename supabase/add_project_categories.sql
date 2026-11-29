-- Create dedicated project_categories table and seed existing categories
create table if not exists public.project_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  "order" integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.project_categories enable row level security;

drop policy if exists "Public can read project_categories" on public.project_categories;
create policy "Public can read project_categories"
  on public.project_categories for select
  using (true);

insert into public.project_categories (name, "order")
select distinct trim(category), row_number() over (order by min(created_at)) - 1
from public.projects
where coalesce(trim(category), '') <> ''
group by trim(category)
on conflict (name) do nothing;

-- ড্যাশবোর্ডের "subscribers, class_sessions আনা যায়নি" ঠিক করে। কোনো ডেটা মুছে না, একাধিকবার run করা যায়।
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz default now()
);
create table if not exists class_sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references batches(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  zoom_url text,
  status text default 'scheduled' check (status in ('scheduled','live','completed','cancelled')),
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);
alter table subscribers enable row level security;
alter table class_sessions enable row level security;

grant insert on subscribers to anon, authenticated;
grant select, update, delete on subscribers to authenticated;
grant select on class_sessions to anon, authenticated;
grant insert, update, delete on class_sessions to authenticated;

drop policy if exists "subscribers join" on subscribers;
create policy "subscribers join" on subscribers for insert with check (true);
drop policy if exists "super admin all" on subscribers;
create policy "super admin all" on subscribers for all using (has_role('super_admin')) with check (has_role('super_admin'));

drop policy if exists "sessions student read" on class_sessions;
create policy "sessions student read" on class_sessions for select using (
  exists (select 1 from enrollments e where e.batch_id = class_sessions.batch_id and e.user_id = auth.uid() and e.status in ('approved','completed'))
  or has_role('content_manager'));
drop policy if exists "sessions admin write" on class_sessions;
create policy "sessions admin write" on class_sessions for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "super admin all" on class_sessions;
create policy "super admin all" on class_sessions for all using (has_role('super_admin')) with check (has_role('super_admin'));

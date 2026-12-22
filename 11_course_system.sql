-- কোর্সের গ্রুপ লিংক (WhatsApp, Messenger ইত্যাদি) ও অ্যাসাইনমেন্ট।
-- Supabase SQL Editor-এ একবার run করুন। কোনো ডেটা মুছে না, একাধিকবার run করা যায়।

create or replace function is_enrolled(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from enrollments where course_id = p_course and user_id = auth.uid() and status in ('approved','completed'))
$$;

create table if not exists course_links (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  kind text not null check (kind in ('whatsapp','messenger','telegram','facebook','other')),
  url text not null check (url like 'https://%'),
  unique (course_id, kind)
);
create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  details text,
  file_url text,
  due_on date,
  created_at timestamptz default now()
);
create table if not exists assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  answer text,
  link text,
  status text not null default 'submitted' check (status in ('submitted','checked')),
  feedback text,
  updated_at timestamptz default now(),
  unique (assignment_id, user_id)
);

alter table course_links enable row level security;
alter table assignments enable row level security;
alter table assignment_submissions enable row level security;
grant select, insert, update, delete on course_links, assignments, assignment_submissions to authenticated;

drop policy if exists "links read" on course_links;
create policy "links read" on course_links for select using (is_enrolled(course_id) or has_role('content_manager') or has_role('super_admin'));
drop policy if exists "links write" on course_links;
create policy "links write" on course_links for all using (has_role('content_manager') or has_role('super_admin')) with check (has_role('content_manager') or has_role('super_admin'));

drop policy if exists "assign read" on assignments;
create policy "assign read" on assignments for select using (is_enrolled(course_id) or has_role('content_manager') or has_role('super_admin'));
drop policy if exists "assign write" on assignments;
create policy "assign write" on assignments for all using (has_role('content_manager') or has_role('super_admin')) with check (has_role('content_manager') or has_role('super_admin'));

drop policy if exists "sub read" on assignment_submissions;
create policy "sub read" on assignment_submissions for select using (user_id = auth.uid() or has_role('content_manager') or has_role('super_admin'));
drop policy if exists "sub insert" on assignment_submissions;
create policy "sub insert" on assignment_submissions for insert with check (
  user_id = auth.uid() and exists (select 1 from assignments a where a.id = assignment_id and is_enrolled(a.course_id)));
drop policy if exists "sub update own" on assignment_submissions;
create policy "sub update own" on assignment_submissions for update using (user_id = auth.uid() and status = 'submitted') with check (
  user_id = auth.uid() and exists (select 1 from assignments a where a.id = assignment_id and is_enrolled(a.course_id)));
drop policy if exists "sub admin" on assignment_submissions;
create policy "sub admin" on assignment_submissions for all using (has_role('content_manager') or has_role('super_admin')) with check (has_role('content_manager') or has_role('super_admin'));

-- শিক্ষার্থী নিজে "দেখা হয়েছে" বা মন্তব্য বসাতে পারবে না
create or replace function guard_submission() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null or has_role('content_manager') or has_role('super_admin') then return new; end if;
  new.status := 'submitted';
  new.feedback := case when tg_op = 'UPDATE' then old.feedback else null end;
  return new;
end $$;
drop trigger if exists guard_submission on assignment_submissions;
create trigger guard_submission before insert or update on assignment_submissions for each row execute function guard_submission();

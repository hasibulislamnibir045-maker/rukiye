-- ============================================================
-- SUPER ADMIN + নিউজলেটার + অর্জন সেকশন। কিছু মুছে না; একাধিকবার run করা যায়।
-- ============================================================
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@ ]+@[^@ ]+\.[^@ ]+$' and length(email) <= 200),
  created_at timestamptz default now()
);
alter table subscribers enable row level security;
drop policy if exists "subscribers join" on subscribers;
create policy "subscribers join" on subscribers for insert with check (true);

insert into site_settings (key, value, label, kind) values
('course25_classes', null, '২৫ দিনের কোর্স: ক্লাসের তালিকা (প্রতি লাইনে একটি)', 'longtext'),
('course25_pdf', null, '২৫ দিনের কোর্স: PDF লিংক', 'text'),
('stat1_value', null, 'অর্জন ১: সংখ্যা (শুধু সত্য তথ্য দিন)', 'text'), ('stat1_label', 'শিক্ষার্থী', 'অর্জন ১: নাম', 'text'),
('stat2_value', null, 'অর্জন ২: সংখ্যা', 'text'), ('stat2_label', 'ভিডিও ক্লাস', 'অর্জন ২: নাম', 'text'),
('stat3_value', null, 'অর্জন ৩: সংখ্যা', 'text'), ('stat3_label', 'সম্পন্ন ব্যাচ', 'অর্জন ৩: নাম', 'text'),
('email', null, 'যোগাযোগের ইমেইল', 'text'),
('telegram_url', null, 'Telegram লিংক', 'text')
on conflict (key) do nothing;

insert into homepage_sections (section_key, title, sort_order) values ('achievements', 'আমাদের অর্জন', 145)
on conflict (section_key) do nothing;

-- সুপার অ্যাডমিন সব টেবিলে সব কাজ করতে পারবে (staff_roles বাদে: অ্যাডমিন বদলানো যাবে শুধু SQL Editor থেকে)
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename <> 'staff_roles' loop
    execute format('drop policy if exists "super admin all" on public.%I', t);
    execute format('create policy "super admin all" on public.%I for all using (has_role(''super_admin'')) with check (has_role(''super_admin''))', t);
  end loop;
end $$;

-- সুপার অ্যাডমিন একজনই
do $$
begin
  if (select count(*) from staff_roles where role = 'super_admin') > 1 then
    raise exception 'একাধিক super_admin আছে। আগে staff_roles থেকে বাড়তি জনকে সরান, তারপর আবার run করুন।';
  end if;
end $$;
create unique index if not exists one_super_admin on staff_roles (role) where role = 'super_admin';

-- যাচাই: কোনো টেবিলে সুরক্ষা (RLS) বন্ধ থাকলে নিচে নাম আসবে। খালি আসা মানে ভালো।
select tablename as "RLS বন্ধ আছে" from pg_tables where schemaname = 'public' and not rowsecurity;

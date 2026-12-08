-- ============================================================
-- PLATFORM PHASE 1 — শুধু নতুন জিনিস যোগ করে, কোনো টেবিল/ডেটা মুছে না
-- আগে 02 ও 03 run করা থাকতে হবে। একাধিকবার run করলেও সমস্যা নেই।
-- ============================================================

create table if not exists hero_slides (
  id uuid primary key default gen_random_uuid(),
  ayah_arabic text,
  ayah_translation text,
  title text not null,
  subtitle text,
  image_url text,
  sort_order int default 100,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'announcement' check (kind in ('batch','zoom','seminar','course','announcement')),
  title text not null,
  details text,
  starts_at timestamptz,
  link_url text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order int default 100,
  is_active boolean default true
);

do $$
declare t text;
begin
  foreach t in array array['hero_slides','events','faqs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "%s public read" on %I', t, t);
    execute format('create policy "%s public read" on %I for select using (is_active)', t, t);
    execute format('drop policy if exists "%s admin write" on %I', t, t);
    execute format('create policy "%s admin write" on %I for all using (has_role(''content_manager'')) with check (has_role(''content_manager''))', t, t);
  end loop;
end $$;

-- বিদ্যমান টেবিলে নতুন কলাম
alter table services add column if not exists details text;
alter table services add column if not exists image_url text;
drop policy if exists "services content write" on services;
create policy "services content write" on services for all using (has_role('content_manager')) with check (has_role('content_manager'));

alter table testimonials add column if not exists video_url text;
alter table testimonials add column if not exists course_name text;
alter table knowledge_items add column if not exists image_url text;
alter table knowledge_items add column if not exists pdf_url text;

-- অ্যাপয়েন্টমেন্ট: টেবিলটি আগে থেকেই ভিন্ন গঠনে আছে, তাই প্রয়োজনীয় কলাম যোগ করা হচ্ছে
alter table appointments add column if not exists full_name text;
alter table appointments add column if not exists phone text;
alter table appointments add column if not exists email text;
alter table appointments add column if not exists service_title text;
alter table appointments add column if not exists preferred_date date;
alter table appointments add column if not exists preferred_time text;
alter table appointments add column if not exists notes text;
alter table appointments add column if not exists admin_note text;
alter table appointments alter column scheduled_at drop not null;  -- আবেদনের সময় এখনো সময় ঠিক হয় না
alter table appointments alter column user_id drop not null;       -- লগইন ছাড়াও আবেদন করা যাবে
alter table appointments alter column status set default 'pending';
alter table appointments enable row level security;

-- রোগীর তথ্য দেখবে শুধু রোগী নিজে, treatment_manager ও super_admin (content_manager নয়)
drop policy if exists "appointments own read" on appointments;
create policy "appointments own read" on appointments for select using (user_id = auth.uid() or has_role('treatment_manager'));
drop policy if exists "appointments admin update" on appointments;
create policy "appointments admin update" on appointments for update using (has_role('treatment_manager')) with check (has_role('treatment_manager'));
drop policy if exists "appointments insert" on appointments;
create policy "appointments insert" on appointments for insert
  with check (status = 'pending' and admin_note is null and (user_id is null or user_id = auth.uid()));

-- ভবিষ্যতের তারিখ দেওয়া (scheduled) পোস্ট সময় হওয়ার আগে কেউ পড়তে পারবে না
drop policy if exists "blogs public read" on blogs;
create policy "blogs public read" on blogs for select using (is_published and (published_at is null or published_at <= now()));

insert into site_settings (key, value, label, kind) values
('color_primary', null, 'প্রধান রং (যেমন #064E3B)', 'text'),
('color_gold', null, 'সোনালি রং (যেমন #D6AD55)', 'text'),
('marketing_title', 'আপনার শারীরিক, মানসিক ও আত্মিক প্রশান্তির পথে আমরা আছি।', 'মার্কেটিং শিরোনাম', 'text'),
('marketing_text', 'কুরআন ও সুন্নাহভিত্তিক শিক্ষা, পরামর্শ এবং রুকইয়াহ সেবার মাধ্যমে জ্ঞান ও সুস্থতার পথে এগিয়ে চলুন।', 'মার্কেটিং লেখা', 'longtext'),
('course25_title', '২৫ দিনের বিশেষ রুকইয়াহ কোর্স', '২৫ দিনের কোর্স: শিরোনাম', 'text'),
('course25_image', null, '২৫ দিনের কোর্স: ছবি', 'image'),
('course25_intro', null, '২৫ দিনের কোর্স: পরিচিতি', 'longtext'),
('course25_topics', null, '২৫ দিনের কোর্স: কী শেখানো হবে (প্রতি লাইনে একটি)', 'longtext'),
('course25_time', null, '২৫ দিনের কোর্স: ক্লাসের সময়', 'text'),
('course25_fee', null, '২৫ দিনের কোর্স: ফি (যেমন ৳২০০০)', 'text'),
('course25_certificate', null, '২৫ দিনের কোর্স: সার্টিফিকেট সুবিধা', 'text'),
('app_url', null, 'অ্যাপ ডাউনলোড লিংক (খালি থাকলে "শিগগিরই আসছে")', 'text'),
('app_image', null, 'অ্যাপের স্ক্রিনশট', 'image'),
('footer_about', 'কুরআন ও সহিহ সুন্নাহভিত্তিক রুকইয়াহ সেবা ও প্রশিক্ষণ কেন্দ্র।', 'ফুটারের পরিচিতি', 'longtext'),
('facebook_url', null, 'Facebook লিংক', 'text'),
('youtube_url', null, 'YouTube লিংক', 'text')
on conflict (key) do nothing;

-- হোমপেজ সেকশনের নতুন ক্রম: শুধু প্রথমবার বসবে, পরে অ্যাডমিনের সাজানো ক্রম অক্ষত থাকবে
do $$
begin
  if not exists (select 1 from homepage_sections where section_key = 'library') then
    insert into homepage_sections (section_key, title, sort_order) values
      ('campaign_video','ক্যাম্পেইন ভিডিও',10),
      ('library','ইসলামিক লাইব্রেরি',20),
      ('services','সেবাসমূহ',30),
      ('intro','পরিচিতি',40),
      ('raqi','রাকি পরিচিতি',50),
      ('testimonials','লিখিত রিভিউ',60),
      ('review_videos','রিভিউ ভিডিও স্ট্রিপ',70),
      ('student_videos','শিক্ষার্থী রিভিউ ভিডিও',80),
      ('blog','ব্লগ',90),
      ('course25','২৫ দিনের কোর্স',100),
      ('courses','সব কোর্স',110),
      ('app','মোবাইল অ্যাপ',120),
      ('events','ইভেন্ট ও ব্যাচ ক্যালেন্ডার',130),
      ('classes','আসন্ন ক্লাস',140),
      ('faq','সাধারণ প্রশ্ন',150),
      ('cta','যোগাযোগ ও আহ্বান',160)
    on conflict (section_key) do update set sort_order = excluded.sort_order, title = excluded.title;
  end if;
end $$;

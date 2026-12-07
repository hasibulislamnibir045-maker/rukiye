-- ============================================================
-- RUQAIYAH EXPANSION SCHEMA (redesign v2) — additive migration
-- Supabase SQL Editor এ একবার run করুন। Existing data অক্ষত থাকবে।
-- ============================================================

-- 1. TESTIMONIALS
create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('patient','student')),
  name text not null,
  designation text,
  content text not null,
  rating int check (rating between 1 and 5),
  photo_url text,
  review_date date default current_date,
  is_approved boolean default false,
  is_featured boolean default false,
  is_active boolean default true,
  sort_order int default 100,
  created_at timestamptz default now()
);
create index if not exists idx_testimonials_kind on testimonials(kind, is_approved, is_active, sort_order);
alter table testimonials enable row level security;
drop policy if exists "testimonials public read" on testimonials;
create policy "testimonials public read" on testimonials for select using (is_approved and is_active);
drop policy if exists "testimonials admin write" on testimonials;
create policy "testimonials admin write" on testimonials for all using (has_role('content_manager')) with check (has_role('content_manager'));

-- 2. REVIEW VIDEOS
create table if not exists review_videos (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('strip','student')),
  title text not null,
  person_name text,
  designation text,
  quote text,
  video_url text not null,
  thumb_url text,
  sort_order int default 100,
  is_active boolean default true,
  created_at timestamptz default now()
);
create index if not exists idx_review_videos_kind on review_videos(kind, is_active, sort_order);
alter table review_videos enable row level security;
drop policy if exists "review_videos public read" on review_videos;
create policy "review_videos public read" on review_videos for select using (is_active);
drop policy if exists "review_videos admin write" on review_videos;
create policy "review_videos admin write" on review_videos for all using (has_role('content_manager')) with check (has_role('content_manager'));

insert into site_settings (key, value, label, kind) values
('campaign_video_url', null, 'ক্যাম্পেইন ভিডিও (YouTube/Drive লিংক)', 'text'),
('campaign_video_title', 'আমাদের সম্পর্কে জানুন', 'ক্যাম্পেইন ভিডিও শিরোনাম', 'text'),
('campaign_video_desc', 'কুরআন ও সহীহ সুন্নাহর আলোকে আমাদের কেন্দ্রের সামগ্রিক পরিচিতি।', 'ক্যাম্পেইন ভিডিও বর্ণনা', 'longtext'),
('announcement_text', null, 'উপরের ঘোষণা বার (খালি রাখলে দেখাবে না)', 'text'),
('review_strip_title', 'রোগী ও শিক্ষার্থীদের রিভিউ ভিডিও', 'রিভিউ ভিডিও স্ট্রিপ শিরোনাম', 'text')
on conflict (key) do nothing;

-- 3. BLOGS
create table if not exists blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null
);
create table if not exists blogs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text,
  content text,
  cover_url text,
  category_id uuid references blog_categories(id) on delete set null,
  reading_minutes int default 5,
  is_published boolean default false,
  published_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists idx_blogs_pub on blogs(is_published, published_at desc);
alter table blogs enable row level security;
alter table blog_categories enable row level security;
drop policy if exists "blogs public read" on blogs;
create policy "blogs public read" on blogs for select using (is_published);
drop policy if exists "blogs admin write" on blogs;
create policy "blogs admin write" on blogs for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "blog_categories public read" on blog_categories;
create policy "blog_categories public read" on blog_categories for select using (true);
drop policy if exists "blog_categories admin write" on blog_categories;
create policy "blog_categories admin write" on blog_categories for all using (has_role('content_manager')) with check (has_role('content_manager'));

-- 4. ISLAMIC KNOWLEDGE HUB
create table if not exists islamic_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  icon text,
  sort_order int default 100,
  is_active boolean default true
);
create table if not exists knowledge_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references islamic_categories(id) on delete cascade,
  title text not null,
  arabic text,
  pronunciation text,
  translation text,
  reference text,
  description text,
  audio_url text,
  is_featured boolean default false,
  is_active boolean default true,
  sort_order int default 100,
  created_at timestamptz default now()
);
create index if not exists idx_kitems_cat on knowledge_items(category_id, is_active, sort_order);
create table if not exists audio_library (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  reciter text,
  category_slug text,
  audio_url text not null,
  is_active boolean default true,
  sort_order int default 100,
  created_at timestamptz default now()
);
create table if not exists masail (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text,
  is_published boolean default true,
  created_at timestamptz default now()
);
create index if not exists idx_masail_pub on masail(is_published);
alter table islamic_categories enable row level security;
alter table knowledge_items enable row level security;
alter table audio_library enable row level security;
alter table masail enable row level security;
drop policy if exists "islamic_categories public read" on islamic_categories;
create policy "islamic_categories public read" on islamic_categories for select using (is_active);
drop policy if exists "islamic_categories admin write" on islamic_categories;
create policy "islamic_categories admin write" on islamic_categories for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "knowledge_items public read" on knowledge_items;
create policy "knowledge_items public read" on knowledge_items for select using (is_active);
drop policy if exists "knowledge_items admin write" on knowledge_items;
create policy "knowledge_items admin write" on knowledge_items for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "audio_library public read" on audio_library;
create policy "audio_library public read" on audio_library for select using (is_active);
drop policy if exists "audio_library admin write" on audio_library;
create policy "audio_library admin write" on audio_library for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "masail public read" on masail;
create policy "masail public read" on masail for select using (is_published);
drop policy if exists "masail admin write" on masail;
create policy "masail admin write" on masail for all using (has_role('content_manager')) with check (has_role('content_manager'));

insert into islamic_categories (slug, name, sort_order) values
('ayat','আয়াত',1),('ruqyah','রুকইয়াহ',2),('hijama','হিজামা',3),
('protection','সুরক্ষার আমল',4),('audio','অডিও',5),('masail','মাসআয়েল',6),
('dua','মাসনুন দোয়া',7),('misc','বিবিধ',8)
on conflict (slug) do nothing;

-- 5. CLASS SESSIONS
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
create index if not exists idx_sessions_batch on class_sessions(batch_id, starts_at);
alter table class_sessions enable row level security;
drop policy if exists "sessions student read" on class_sessions;
create policy "sessions student read" on class_sessions for select
  using (
    exists (select 1 from enrollments e
            where e.batch_id = class_sessions.batch_id
            and e.user_id = auth.uid()
            and e.status in ('approved','completed'))
    or has_role('content_manager')
  );
drop policy if exists "sessions admin write" on class_sessions;
create policy "sessions admin write" on class_sessions for all
  using (has_role('content_manager')) with check (has_role('content_manager'));

-- 6. APPOINTMENTS
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  full_name text not null,
  phone text not null,
  email text,
  service_title text,
  preferred_date date,
  preferred_time text,
  notes text,
  status text default 'pending' check (status in ('pending','approved','completed','cancelled')),
  admin_note text,
  created_at timestamptz default now()
);
create index if not exists idx_appt_status on appointments(status, created_at desc);
alter table appointments enable row level security;
drop policy if exists "appointments own read" on appointments;
create policy "appointments own read" on appointments for select using (user_id = auth.uid() or has_role('content_manager'));
drop policy if exists "appointments insert" on appointments;
create policy "appointments insert" on appointments for insert with check (true);
drop policy if exists "appointments admin update" on appointments;
create policy "appointments admin update" on appointments for update using (has_role('content_manager')) with check (has_role('content_manager'));

-- 7. CMS / STRUCTURE TABLES
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  is_active boolean default true,
  sort_order int default 100,
  created_at timestamptz default now()
);
create table if not exists navigation_menus (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  url text not null,
  parent_id uuid references navigation_menus(id),
  sort_order int default 100,
  is_active boolean default true
);
create table if not exists homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text unique not null,
  title text,
  is_enabled boolean default true,
  sort_order int default 100
);
create table if not exists media_library (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'site-images',
  path text not null,
  url text not null,
  kind text default 'image' check (kind in ('image','audio','video','document')),
  folder text default 'general',
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);
create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity text,
  entity_id text,
  created_at timestamptz default now()
);
alter table announcements enable row level security;
alter table navigation_menus enable row level security;
alter table homepage_sections enable row level security;
alter table media_library enable row level security;
alter table activity_logs enable row level security;
drop policy if exists "announcements public read" on announcements;
create policy "announcements public read" on announcements for select using (is_active);
drop policy if exists "announcements admin write" on announcements;
create policy "announcements admin write" on announcements for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "nav public read" on navigation_menus;
create policy "nav public read" on navigation_menus for select using (is_active);
drop policy if exists "nav admin write" on navigation_menus;
create policy "nav admin write" on navigation_menus for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "sections public read" on homepage_sections;
create policy "sections public read" on homepage_sections for select using (true);
drop policy if exists "sections admin write" on homepage_sections;
create policy "sections admin write" on homepage_sections for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "media admin all" on media_library;
create policy "media admin all" on media_library for all using (has_role('content_manager')) with check (has_role('content_manager'));
drop policy if exists "logs admin read" on activity_logs;
create policy "logs admin read" on activity_logs for select using (has_role('content_manager'));
drop policy if exists "logs admin write" on activity_logs;
create policy "logs admin write" on activity_logs for insert with check (has_role('content_manager'));

insert into homepage_sections (section_key, title, sort_order) values
('announcement','ঘোষণা',1),('hero','হিরো',2),('intro','পরিচিতি',3),
('services','সেবাসমূহ',4),('raqi','রাকি পরিচিতি',5),('testimonials','রিভিউ',6),
('review_videos','রিভিউ ভিডিও স্ট্রিপ',7),('courses','কোর্স',8),('classes','আসন্ন ক্লাস',9),
('knowledge','ইসলামিক জ্ঞান',10),('blog','ব্লগ',11),('campaign_video','ক্যাম্পেইন ভিডিও',12),
('student_videos','শিক্ষার্থী রিভিউ ভিডিও',13),('cta','ফাইনাল CTA',14)
on conflict (section_key) do nothing;

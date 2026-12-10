-- রোগীদের রিভিউ ভিডিও ও প্রতিটি কোর্সের ভিডিও। Supabase SQL Editor-এ একবার run করুন; কোনো ডেটা মুছবে না।
alter table review_videos drop constraint if exists review_videos_kind_check;
alter table review_videos add constraint review_videos_kind_check check (kind in ('strip','student','patient'));
alter table courses add column if not exists video_url text;
insert into homepage_sections (section_key, title, sort_order)
select 'patient_videos', 'রোগীদের রিভিউ ভিডিও', sort_order + 1 from homepage_sections where section_key = 'student_videos'
on conflict (section_key) do nothing;

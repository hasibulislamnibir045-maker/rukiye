-- Step 2: Admin-editable site content + image bucket
create table site_settings (
  key text primary key,
  value text,
  label text,
  kind text default 'text' check (kind in ('text','longtext','image'))
);
alter table site_settings enable row level security;
create policy "public read" on site_settings for select using (true);
create policy "content edit" on site_settings for all
  using (has_role('content_manager')) with check (has_role('content_manager'));

insert into site_settings (key, value, label, kind) values
('site_name','রুকইয়াহ শরইয়াহ হেলিং সেন্টার','সেন্টারের নাম','text'),
('hero_tagline','কুরআন ও সহিহ সুন্নাহর আলোকে রুকইয়াহ শিক্ষা ও সেবার বিশ্বস্ত ঠিকানা।','ট্যাগলাইন','longtext'),
('hero_image',null,'হিরো ছবি','image'),
('logo_url',null,'লোগো','image'),
('cta_course','প্রশিক্ষণ কোর্সে ভর্তি হোন','বাটন ১ লেখা','text'),
('cta_treatment','চিকিৎসাসেবা গ্রহণ করুন','বাটন ২ লেখা','text'),
('intro_title','আমাদের পরিচিতি','পরিচিতির শিরোনাম','text'),
('intro_text',null,'পরিচিতির লেখা','longtext'),
('instructor_name','হাফেজ মাওলানা জামালুদ্দীন যশোরী','ইন্সট্রাক্টরের নাম','text'),
('instructor_image',null,'ইন্সট্রাক্টরের ছবি','image'),
('instructor_bio',null,'ইন্সট্রাক্টরের পরিচিতি','longtext'),
('phone',null,'ফোন','text'),
('whatsapp',null,'WhatsApp নম্বর (দেশকোডসহ, যেমন 8801XXXXXXXXX)','text'),
('address',null,'ঠিকানা','longtext'),
('map_url',null,'Google Map লিংক','text');

insert into storage.buckets (id, name, public) values ('site-images','site-images',true) on conflict do nothing;
create policy "site images read" on storage.objects for select using (bucket_id = 'site-images');
create policy "site images write" on storage.objects for all
  using (bucket_id = 'site-images' and has_role('content_manager'))
  with check (bucket_id = 'site-images' and has_role('content_manager'));

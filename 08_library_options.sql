-- ইসলামিক লাইব্রেরি: অ্যাডমিন নিজে নতুন অপশন (বিভাগ) ও তার ভেতরে উপ-অপশন যোগ করতে পারবে।
-- Supabase SQL Editor-এ একবার run করুন। কোনো ডেটা মুছবে না, একাধিকবার run করা যায়।
alter table islamic_categories add column if not exists parent_id uuid references islamic_categories(id) on delete cascade;
create index if not exists idx_icat_parent on islamic_categories(parent_id);
grant select on islamic_categories to anon, authenticated;
grant insert, update, delete on islamic_categories to authenticated;
grant select on knowledge_items to anon, authenticated;
grant insert, update, delete on knowledge_items to authenticated;

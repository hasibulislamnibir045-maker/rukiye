-- Supabase SQL Editor-এ একবার run করুন। কোনো ডেটা মুছবে না, একাধিকবার run করা যায়।

-- ১. ভিজিটরের ক্যালেন্ডারে ক্লাসের নাম ও সময় (Zoom লিংক ছাড়া)
create or replace function public_schedule() returns table(title text, starts_at timestamptz, status text)
language sql stable security definer set search_path = public as $$
  select s.title, s.starts_at, s.status from class_sessions s
  join batches b on b.id = s.batch_id join courses c on c.id = b.course_id
  where c.is_published and coalesce(s.status, 'scheduled') <> 'cancelled' and s.starts_at > now() - interval '45 days'
  order by s.starts_at limit 200
$$;
revoke all on function public_schedule() from public;
grant execute on function public_schedule() to anon, authenticated;

-- ২. কোর্স কনটেন্টে ভিডিও, অডিও, PDF ছাড়াও ছবি, ফাইল ও লিংক
alter table media_links drop constraint if exists media_links_kind_check;
alter table media_links add constraint media_links_kind_check check (kind in ('video','audio','pdf','image','file','link')) not valid;

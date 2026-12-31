-- 12: "permission denied for table ..." ঠিক করে এবং hmjamalhusain2@gmail.com-কে অ্যাডমিন বানায়।
-- কোনো ডেটা মুছে না, একাধিকবার run করা যায়। Supabase SQL Editor-এ পুরোটা একসাথে run করুন।

-- ১) যেসব টেবিলে সুরক্ষা (RLS) চালু আছে, সেগুলোতে লগইন করা ব্যবহারকারীর ও অতিথির অনুমতি দেয়।
--    কে কী দেখতে/বদলাতে পারবে সেটা আগের মতোই RLS policy ঠিক করে। staff_roles বাদ থাকে।
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and rowsecurity and tablename <> 'staff_roles' loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ২) একাধিক অ্যাডমিন রাখার অনুমতি (আগে শুধু একজন সুপার অ্যাডমিন রাখা যেত)
drop index if exists one_super_admin;

-- ৩) hmjamalhusain2@gmail.com সুপার অ্যাডমিন (আগের অ্যাডমিন যেমন ছিল তেমনই থাকে)
do $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = 'hmjamalhusain2@gmail.com';
  if uid is null then
    raise exception 'এই ইমেইলে এখনো অ্যাকাউন্ট নেই। আগে ওয়েবসাইটের "নতুন অ্যাকাউন্ট" থেকে এই ইমেইলে অ্যাকাউন্ট খুলুন, তারপর এই SQL আবার run করুন।';
  end if;
  if not exists (select 1 from staff_roles where user_id = uid and role = 'super_admin') then
    insert into staff_roles (user_id, role) values (uid, 'super_admin');
  end if;
end $$;

-- যাচাই: কে কে অ্যাডমিন
select u.email, s.role from staff_roles s join auth.users u on u.id = s.user_id order by s.role, u.email;

-- কোর্স ভর্তি: এক ধাপে আবেদন + পেমেন্ট, আর শিক্ষার্থী নিজে নিজেকে অনুমোদন দিতে পারবে না।
-- Supabase SQL Editor-এ একবার run করুন। কোনো ডেটা মুছবে না, একাধিকবার run করা যায়।

-- ১. সাধারণ ব্যবহারকারী ভর্তি বা পেমেন্টের অবস্থা শুধু 'pending' রাখতে পারবে
create or replace function guard_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or has_role('super_admin') or has_role('content_manager') then return new; end if;
  if tg_op = 'INSERT' then new.status := 'pending';
  elsif new.status is distinct from old.status and new.status <> 'pending' then
    raise exception 'অনুমোদন দেওয়ার অনুমতি নেই';
  end if;
  return new;
end $$;
drop trigger if exists guard_status on enrollments;
create trigger guard_status before insert or update on enrollments for each row execute function guard_status();
drop trigger if exists guard_status on payments;
create trigger guard_status before insert or update on payments for each row execute function guard_status();

-- ২. আবেদন: ফি সার্ভার থেকে বসে, আসন যাচাই হয়, আবেদন ও পেমেন্ট একসাথে সেভ হয়
create or replace function apply_course(p_batch uuid, p_method text, p_trx text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); b record; c record; e record; eid uuid;
begin
  if u is null then raise exception 'আগে লগইন করুন'; end if;
  if length(trim(coalesce(p_trx, ''))) < 4 or length(p_trx) > 60 then raise exception 'সঠিক ট্রানজেকশন আইডি দিন'; end if;
  if p_method not in ('bKash', 'Nagad', 'সরাসরি নগদ') then raise exception 'পেমেন্ট মাধ্যম ঠিক নয়'; end if;
  select * into b from batches where id = p_batch for update;
  if not found then raise exception 'ব্যাচ পাওয়া যায়নি'; end if;
  select * into c from courses where id = b.course_id and is_published;
  if not found then raise exception 'কোর্সটি এখন চালু নেই'; end if;
  select * into e from enrollments where user_id = u and batch_id = p_batch limit 1;
  if found and e.status <> 'rejected' then raise exception 'আপনি এই ব্যাচে আগেই আবেদন করেছেন'; end if;
  if batch_open_seats(p_batch) <= 0 then raise exception 'আসন পূর্ণ হয়ে গেছে'; end if;
  if e.id is not null then
    update enrollments set status = 'pending' where id = e.id; eid := e.id;
  else
    insert into enrollments (user_id, course_id, batch_id, status) values (u, c.id, p_batch, 'pending') returning id into eid;
  end if;
  insert into payments (user_id, purpose, ref_id, amount_bdt, method, trx_id, status)
  values (u, 'course', eid, c.fee_bdt, p_method, trim(p_trx), 'pending');
  return eid;
end $$;
revoke all on function apply_course(uuid, text, text) from public, anon;
grant execute on function apply_course(uuid, text, text) to authenticated;

-- ৩. পেমেন্ট নম্বর (অ্যাডমিন → সেটিংস থেকে বসাবেন)
insert into site_settings (key, value, label, kind) values
('pay_bkash', null, 'bKash নম্বর (শিক্ষার্থী এখানে টাকা পাঠাবে)', 'text'),
('pay_nagad', null, 'Nagad নম্বর', 'text'),
('pay_note', null, 'পেমেন্টের নির্দেশনা', 'longtext')
on conflict (key) do nothing;

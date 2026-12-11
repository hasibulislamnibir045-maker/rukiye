const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ST = { pending: 'অনুমোদনের অপেক্ষায়', approved: 'চলমান', rejected: 'বাতিল হয়েছে — কোর্স পেজ থেকে আবার আবেদন করুন', completed: 'সম্পন্ন' };
const out = el('a', 'btn fill', 'লগআউট'); out.href = '#'; out.style.marginLeft = 'auto';
out.onclick = async e => { e.preventDefault(); await sb.auth.signOut(); location.href = 'index.html'; };
document.querySelector('.qa')?.append(out);
(async () => {
  const user = (await sb.auth.getUser()).data.user;
  if (!user) return location.href = 'login.html?next=dashboard.html';
  const { data: boss } = await sb.rpc('has_role', { r: 'super_admin' });
  if (boss) { const a = el('a', 'btn fill', '⚙ অ্যাডমিন প্যানেল'); a.href = 'admin.html'; document.querySelector('.qa').prepend(a); }
  const { data: p } = await sb.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
  if (p?.full_name) $('hi').textContent = 'আসসালামু আলাইকুম, ' + p.full_name;
  const { data: en } = await sb.from('enrollments').select('*').eq('user_id', user.id);
  const mine = (en || []).map(x => x.id);
  const [ev, cert, seen] = await Promise.all([
    sb.from('events').select('id', { count: 'exact', head: true }).eq('is_active', true).gte('starts_at', new Date().toISOString()),
    mine.length ? sb.from('certificates').select('id', { count: 'exact', head: true }).in('enrollment_id', mine) : { count: 0 },
    sb.from('lesson_progress').select('lesson_id', { count: 'exact', head: true }).eq('user_id', user.id)]);
  [['আমার কোর্স', mine.length], ['আসন্ন ইভেন্ট', ev.count], ['সার্টিফিকেট', cert.count], ['সম্পন্ন ক্লাস', seen.count]]
    .forEach(([t, n]) => { const d = el('div'); d.append(el('span', null, t), el('b', null, (n || 0).toLocaleString('bn-BD'))); $('dstats').append(d); });
  // class routine of the batches this student is approved for
  const bids = (en || []).filter(x => ['approved', 'completed'].includes(x.status)).map(x => x.batch_id).filter(Boolean);
  if (bids.length) {
    const { data: ss } = await sb.from('class_sessions').select('*').in('batch_id', bids).neq('status', 'cancelled')
      .gte('starts_at', new Date(Date.now() - 3 * 36e5).toISOString()).order('starts_at').limit(30);
    if (ss?.length) { $('routine').replaceChildren(); ss.forEach(c => {
      const row = el('div', 'cls-row'), info = el('div');
      info.append(el('b', null, c.title), el('small', 'block', new Date(c.starts_at).toLocaleString('bn-BD', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })));
      row.append(info);
      if (/^https:\/\//.test(c.zoom_url || '')) { const a = el('a', 'btn fill', 'যোগ দিন'); a.href = c.zoom_url; a.target = '_blank'; a.rel = 'noopener'; row.append(a); }
      $('routine').append(row);
    }); } else $('routine').replaceChildren(el('p', null, 'নতুন ক্লাসের তারিখ এখনো দেওয়া হয়নি।'));
  }
  if (!en?.length) return $('list').append(el('p', null, 'আপনি এখনো কোনো কোর্সে আবেদন করেননি।'));
  const [{ data: courses }, { data: lessons }, { data: prog }] = await Promise.all([
    sb.from('courses').select('id,title'), sb.from('lessons').select('id,course_id'), sb.from('lesson_progress').select('lesson_id').eq('user_id', user.id)]);
  const done = new Set((prog || []).map(x => x.lesson_id));
  en.forEach(e => {
    const c = (courses || []).find(x => x.id === e.course_id) || {}, ls = (lessons || []).filter(l => l.course_id === e.course_id);
    const n = ls.filter(l => done.has(l.id)).length, card = el('div', 'card');
    card.append(el('h3', null, c.title || 'কোর্স'), el('span', 'badge', ST[e.status]));
    if (['approved', 'completed'].includes(e.status)) {
      const bar = el('div', 'bar'), f = el('div'); f.style.width = ls.length ? n / ls.length * 100 + '%' : '0'; bar.append(f);
      const go = el('a', 'btn fill', 'ক্লাসে যান'); go.href = 'learn.html?course=' + e.course_id; 
      card.append(el('p', null, `অগ্রগতি: ${n} / ${ls.length || 25}`), bar, go);
    }
    $('list').append(card);
  });
  const { data: cs } = await sb.from('certificates').select('code,issued_on').in('enrollment_id', en.map(x => x.id));
  if (cs?.length) { $('certs').innerHTML = ''; cs.forEach(c => { const a = el('a', 'btn fill', 'সার্টিফিকেট দেখুন — ' + c.code); a.href = 'cert.html?code=' + c.code; a.style.margin = '4px'; $('certs').append(a); }); }
})();

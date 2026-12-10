const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ST = { pending: 'অনুমোদনের অপেক্ষায়', approved: 'চলমান', rejected: 'বাতিল', completed: 'সম্পন্ন' };
const out = el('a', 'btn fill', 'লগআউট'); out.href = '#'; out.style.marginLeft = 'auto';
out.onclick = async e => { e.preventDefault(); await sb.auth.signOut(); location.href = 'index.html'; };
document.querySelector('.qa')?.append(out);
(async () => {
  const user = (await sb.auth.getUser()).data.user;
  if (!user) return location.href = 'login.html?next=dashboard.html';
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

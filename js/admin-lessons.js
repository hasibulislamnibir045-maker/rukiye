const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
async function ok(p) { const { error } = await p; if (error) { say('হয়নি (অনুমতি আছে?): ' + error.message); return false; } say(''); return true; }
(async () => {
  const { data: { user } } = await sb.auth.getUser(); if (!user) return location.href = 'login.html?next=admin-lessons.html';
  const { data: cs } = await sb.from('courses').select('id,title'); (cs || []).forEach(c => { const o = el('option', c.title); o.value = c.id; $('c').append(o); });
  $('c').onchange = load; load();
})();
$('lf').onsubmit = async e => {
  e.preventDefault();
  if (await ok(sb.from('lessons').upsert({ course_id: $('c').value, day_no: +$('dn').value, title: $('tt').value, description: $('ds').value, notes: $('nt').value }, { onConflict: 'course_id,day_no' }))) { e.target.reset(); load(); }
};
async function load() {
  const box = $('ls'); box.innerHTML = ''; if (!$('c').value) return;
  const { data: L } = await sb.from('lessons').select('*').eq('course_id', $('c').value).order('day_no');
  for (const l of L || []) {
    const { data: M } = await sb.from('media_links').select('*').eq('lesson_id', l.id).order('sort');
    const card = el('div', null, 'card'), h = el('div', null, 'row'); h.append(el('b', `Day ${l.day_no}: ${l.title}`));
    const del = el('button', 'মুছুন'); del.onclick = async () => { if (confirm('এই দিনের ক্লাস মুছবেন?') && await ok(sb.from('lessons').delete().eq('id', l.id))) load(); }; h.append(del); card.append(h);
    (M || []).forEach(m => { const r = el('div', null, 'row'); r.append(el('span', `${m.kind} · ${m.provider} · ${m.title || m.url.slice(0, 40)}`));
      const d = el('button', 'সরান'); d.onclick = async () => { if (await ok(sb.from('media_links').delete().eq('id', m.id))) load(); }; r.append(d); card.append(r); });
    const f = el('form'); f.innerHTML = '<select><option value="video">ভিডিও</option><option value="audio">অডিও</option><option value="pdf">PDF</option></select><input placeholder="লিংক (YouTube / Drive / অডিও লিংক, https://...)" required><input placeholder="শিরোনাম (ঐচ্ছিক)"><button>লিংক যোগ করুন</button>';
    f.onsubmit = async e => { e.preventDefault(); const [k, u, t] = f.querySelectorAll('select,input');
      if (!/^https:\/\//.test(u.value)) return say('লিংক https:// দিয়ে শুরু হতে হবে');
      if (await ok(sb.from('media_links').insert({ lesson_id: l.id, kind: k.value, url: u.value.trim(), title: t.value, provider: providerOf(u.value) }))) load(); };
    card.append(f); box.append(card);
  }
}

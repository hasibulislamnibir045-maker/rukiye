const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
async function ok(p) { const { error } = await p; if (error) { say('হয়নি (অনুমতি আছে?): ' + error.message); return false; } say(''); return true; }
(async () => {
  const { data: { user } } = await sb.auth.getUser(); if (!user) return location.href = 'login.html?next=admin-lessons.html';
  const { data: cs } = await sb.from('courses').select('id,title'); (cs || []).forEach(c => { const o = el('option', c.title); o.value = c.id; $('c').append(o); });
  const want = new URLSearchParams(location.search).get('course'); if (want) $('c').value = want;
  $('c').onchange = load; load();
})();
$('lf').onsubmit = async e => {
  e.preventDefault();
  if (await ok(sb.from('lessons').upsert({ course_id: $('c').value, day_no: +$('dn').value, title: $('tt').value, description: $('ds').value, notes: $('nt').value }, { onConflict: 'course_id,day_no' }))) { e.target.reset(); load(); }
};
// paste many classes at once: "title | video link | PDF link" per line
$('bulk').onsubmit = async e => {
  e.preventDefault();
  const course_id = $('c').value; if (!course_id) return say('আগে একটি কোর্স যোগ করুন।');
  const rows = $('blk').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
  if (rows.some(r => r.slice(1).some(u => u && !/^https:\/\//.test(u)))) return say('সব লিংক https:// দিয়ে শুরু হতে হবে');
  const { data: have } = await sb.from('lessons').select('day_no').eq('course_id', course_id);
  const from = Math.max(0, ...(have || []).map(x => x.day_no));
  const { data: made, error } = await sb.from('lessons').insert(rows.map((r, i) => ({ course_id, day_no: from + i + 1, title: r[0], description: '', notes: '' }))).select();
  if (error || !made?.length) return say('হয়নি (অনুমতি আছে?): ' + (error?.message || ''));
  const media = made.flatMap(l => {
    const r = rows[l.day_no - from - 1];
    return [['video', r[1]], ['pdf', r[2]]].filter(m => m[1]).map(([kind, url]) => ({ lesson_id: l.id, kind, url, title: '', provider: providerOf(url) }));
  });
  if (media.length && !(await ok(sb.from('media_links').insert(media)))) return load();
  e.target.reset(); say(`${made.length}টি ক্লাস যোগ হয়েছে ✓`); load();
};
async function load() {
  const box = $('ls'); box.innerHTML = ''; if (!$('c').value) return;
  const { data: L } = await sb.from('lessons').select('*').eq('course_id', $('c').value).order('day_no');
  for (const l of L || []) {
    const { data: M } = await sb.from('media_links').select('*').eq('lesson_id', l.id).order('sort');
    const card = el('div', null, 'card'), h = el('div', null, 'row'); h.append(el('b', `Day ${l.day_no}: ${l.title}`));
    const ed = el('button', 'সম্পাদনা'); ed.onclick = () => { $('dn').value = l.day_no; $('tt').value = l.title; $('ds').value = l.description || ''; $('nt').value = l.notes || ''; $('lf').scrollIntoView({ behavior: 'smooth' }); }; h.append(ed);
    const del = el('button', 'মুছুন'); del.onclick = async () => { if (confirm('এই দিনের ক্লাস মুছবেন?') && await ok(sb.from('lessons').delete().eq('id', l.id))) load(); }; h.append(del); card.append(h);
    (M || []).forEach(m => { const r = el('div', null, 'row'); r.append(el('span', `${m.kind} · ${m.provider} · ${m.title || m.url.slice(0, 40)}`));
      const d = el('button', 'সরান'); d.onclick = async () => { if (await ok(sb.from('media_links').delete().eq('id', m.id))) load(); }; r.append(d); card.append(r); });
    const f = el('form'); f.innerHTML = '<select><option value="video">ভিডিও</option><option value="audio">অডিও</option><option value="pdf">PDF</option><option value="image">ছবি</option><option value="file">ফাইল (Word, PowerPoint)</option><option value="link">অন্য লিংক</option></select><input placeholder="লিংক (Facebook / YouTube / Drive, https://...)" required><label>অথবা PDF / অডিও / ছবি / ফাইল আপলোড করুন<input type="file" accept="application/pdf,audio/*,image/*,.doc,.docx,.ppt,.pptx"></label><input placeholder="শিরোনাম (ঐচ্ছিক)"><button>লিংক যোগ করুন</button>';
    const [kind, link, pick] = f.querySelectorAll('select,input');
    pick.onchange = async () => {
      const file = pick.files[0]; if (!file) return;
      if (file.size > 20 * 1024 * 1024) return say('ফাইল ২০ MB-এর বেশি। Google Drive-এ রেখে লিংক দিন।');
      say('আপলোড হচ্ছে...');
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `lessons/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from('site-images').upload(path, file, { contentType: file.type });
      if (error) return say('আপলোড হয়নি: ' + error.message);
      link.value = sb.storage.from('site-images').getPublicUrl(path).data.publicUrl;
      kind.value = file.type === 'application/pdf' ? 'pdf' : file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('image/') ? 'image' : 'file';
      say('আপলোড হয়েছে ✓ এবার "লিংক যোগ করুন" চাপুন।');
    };
    f.onsubmit = async e => { e.preventDefault(); const [k, u, , t] = f.querySelectorAll('select,input');
      if (!/^https:\/\//.test(u.value)) return say('লিংক https:// দিয়ে শুরু হতে হবে');
      if (await ok(sb.from('media_links').insert({ lesson_id: l.id, kind: k.value, url: u.value.trim(), title: t.value, provider: providerOf(u.value) }))) load(); };
    card.append(f); box.append(card);
  }
}

// Library folders: make folders, drop many files in, rename or remove them
const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
let cats = [];
const SPECIAL = ['audio', 'masail'];

async function ok(q) { const { data, error } = await q.select(); if (error || !data?.length) { say('হয়নি (অনুমতি আছে?)' + (error ? ': ' + error.message : '')); return null; } say(''); return data; }
const path = c => !c ? '' : (c.parent_id ? (cats.find(x => x.id === c.parent_id)?.name || '') + ' › ' : '') + c.name;
const kind = (f, u) => /pdf/.test(f?.type || u) || /\.pdf($|\?)/i.test(u || '') ? 'pdf_url' : /^audio/.test(f?.type || '') || /\.(mp3|m4a|ogg|wav)($|\?)/i.test(u || '') ? 'audio_url' : /^image/.test(f?.type || '') || /\.(jpe?g|png|webp)($|\?)/i.test(u || '') ? 'image_url' : 'pdf_url';

async function loadCats() {
  const { data } = await sb.from('islamic_categories').select('id,name,slug,parent_id,sort_order').order('sort_order'); cats = (data || []).filter(c => !SPECIAL.includes(c.slug));
  const opts = (blank) => { const o = [...(blank ? [['', 'কোনোটার ভেতরে না — মূল ফোল্ডার']] : [])]; cats.filter(c => !c.parent_id).forEach(t => { o.push([t.id, t.name]); cats.filter(s => s.parent_id === t.id).forEach(s => o.push([s.id, '— ' + s.name])); }); return o; };
  const fill = (s, list) => { const v = s.value; s.replaceChildren(...list.map(([v, t]) => { const o = el('option', t); o.value = v; return o; })); if (v) s.value = v; };
  fill($('fp'), [['', 'কোনোটার ভেতরে না — মূল ফোল্ডার'], ...cats.filter(c => !c.parent_id).map(c => [c.id, c.name])]);
  fill($('fd'), opts(false)); await showFiles();
}
async function showFiles() {
  const id = $('fd').value, box = $('fi'); box.replaceChildren(); if (!id) return box.append(el('p', 'আগে একটি ফোল্ডার বানান।'));
  $('ct').textContent = 'ফোল্ডারের ফাইল: ' + path(cats.find(c => c.id === id));
  const { data } = await sb.from('knowledge_items').select('*').eq('category_id', id).order('sort_order').order('created_at');
  if (!data?.length) box.append(el('p', 'এই ফোল্ডারে এখনো কিছু নেই।'));
  (data || []).forEach(r => {
    const row = el('div', null, 'row'), info = el('div', r.title + (r.is_active ? '' : ' (লুকানো)')); info.style.cssText = 'flex:1;overflow-wrap:anywhere';
    const bt = (t, fn) => { const b = el('button', t); b.type = 'button'; b.style.margin = '2px'; b.onclick = fn; return b; };
    row.append(info, bt('নাম বদলান', async () => { const t = prompt('নতুন শিরোনাম', r.title); if (t && t.trim() && await ok(sb.from('knowledge_items').update({ title: t.trim() }).eq('id', r.id))) showFiles(); }),
      bt(r.is_active ? 'লুকান' : 'দেখান', async () => { if (await ok(sb.from('knowledge_items').update({ is_active: !r.is_active }).eq('id', r.id))) showFiles(); }),
      bt('মুছুন', async () => { if (confirm('"' + r.title + '" মুছবেন?') && await ok(sb.from('knowledge_items').delete().eq('id', r.id))) showFiles(); }));
    box.append(row);
  });
}
async function nextOrder(id) { const { data } = await sb.from('knowledge_items').select('sort_order').eq('category_id', id).order('sort_order', { ascending: false }).limit(1); return (data?.[0]?.sort_order || 0) + 1; }

$('ff').onsubmit = async e => {
  e.preventDefault();
  const p = $('fp').value || null;
  if (await ok(sb.from('islamic_categories').insert({ name: $('fn').value.trim(), parent_id: p, slug: 'c' + Date.now().toString(36), sort_order: 100 }))) { e.target.reset(); say('ফোল্ডার তৈরি হয়েছে ✓'); loadCats(); }
};
$('fd').onchange = showFiles;
SURAHS.forEach((name, i) => { const o = el('option', `${(i + 1).toLocaleString('bn-BD')}. ${name}`); o.value = i + 1; $('as').append(o); });
$('af').onsubmit = async e => {
  e.preventDefault();
  const n = +$('as').value, no = +$('an').value, name = 'সূরা ' + SURAHS[n - 1], btn = e.submitter; btn.disabled = true;
  try {
    const { data: top } = await sb.from('islamic_categories').select('id').eq('slug', 'ayat').maybeSingle();
    if (!top) return say('"আয়াত" বিভাগ পাওয়া যায়নি।');
    let { data: folder } = await sb.from('islamic_categories').select('id').eq('slug', 'surah-' + n).maybeSingle();
    if (!folder) folder = (await ok(sb.from('islamic_categories').insert({ name, slug: 'surah-' + n, parent_id: top.id, sort_order: n })))?.[0];
    if (!folder) return;
    const row = { category_id: folder.id, title: 'আয়াত ' + no.toLocaleString('bn-BD'), arabic: $('aa').value.trim() || null, pronunciation: $('ap').value.trim() || null, translation: $('at').value.trim(), reference: `${name}, আয়াত ${no.toLocaleString('bn-BD')}`, sort_order: no };
    const { data: old } = await sb.from('knowledge_items').select('id').eq('category_id', folder.id).eq('sort_order', no).eq('title', row.title).maybeSingle();
    if (old && !confirm(`${row.reference} আগে থেকেই আছে। বদলে দেবেন?`)) return;
    if (await ok(old ? sb.from('knowledge_items').update(row).eq('id', old.id) : sb.from('knowledge_items').insert(row))) {
      $('an').value = no + 1; $('aa').value = $('ap').value = $('at').value = '';
      say(`${row.reference} সেভ হয়েছে ✓`); await loadCats(); $('fd').value = folder.id; showFiles();
    }
  } finally { btn.disabled = false; }
};
$('up').onclick = async () => {
  const id = $('fd').value, files = [...$('fl').files]; if (!id) return say('আগে ফোল্ডার বাছুন।'); if (!files.length) return say('ফাইল বাছুন।');
  let n = await nextOrder(id), good = 0; $('up').disabled = true;
  for (const [i, f] of files.entries()) {
    say(`আপলোড হচ্ছে ${(i + 1).toLocaleString('bn-BD')}/${files.length.toLocaleString('bn-BD')}...`);
    if (f.size > 20 * 1024 * 1024) { say(f.name + ' ২০ MB-এর বেশি, বাদ দেওয়া হলো।'); continue; }
    const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const p = `library/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from('site-images').upload(p, f, { contentType: f.type });
    if (error) { say('আপলোড হয়নি: ' + error.message); continue; }
    const url = sb.storage.from('site-images').getPublicUrl(p).data.publicUrl;
    if (await ok(sb.from('knowledge_items').insert({ category_id: id, title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), [kind(f, '')]: url, sort_order: n++ }))) good++;
  }
  $('up').disabled = false; $('fl').value = ''; say(`${good.toLocaleString('bn-BD')}টি ফাইল যোগ হয়েছে ✓`); showFiles();
};
$('al').onclick = async () => {
  const id = $('fd').value, rows = $('ln').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
  if (!id || !rows.length) return say('ফোল্ডার বাছুন আর লিংক দিন।');
  if (rows.some(r => !/^https:\/\//.test(r[1] || ''))) return say('প্রতি লাইনে শিরোনাম | https://লিংক দিন।');
  let n = await nextOrder(id);
  if (await ok(sb.from('knowledge_items').insert(rows.map(r => ({ category_id: id, title: r[0], [kind(null, r[1])]: r[1], sort_order: n++ }))))) { $('ln').value = ''; say('যোগ হয়েছে ✓'); showFiles(); }
};
(async () => { if (!(await sb.auth.getUser()).data.user) return location.href = 'login.html?next=admin-library.html'; loadCats(); })();

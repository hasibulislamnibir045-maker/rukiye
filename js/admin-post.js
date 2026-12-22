// One upload screen per kind of library content; each shows only the boxes that kind needs.
const $ = id => document.getElementById(id), say = t => { $('msg').textContent = t || ''; };
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const bnum = n => Number(n).toLocaleString('bn-BD');

const F = {
  title: l => ({ k: 'title', label: l, required: true }),
  arabic: { k: 'arabic', label: 'আরবি', rows: 3, ar: true },
  pron: { k: 'pronunciation', label: 'বাংলা উচ্চারণ', rows: 2 },
  meaning: req => ({ k: 'translation', label: 'বাংলা অর্থ', rows: 3, required: req }),
  ref: { k: 'reference', label: 'সূত্র (যেমন: সহিহ বুখারি, হাদিস নম্বর)' },
  note: l => ({ k: 'description', label: l, rows: 4 }),
  audio: { k: 'audio_url', label: 'অডিও লিংক বা ফাইল (ঐচ্ছিক)', upload: 'audio/*' },
  image: { k: 'image_url', label: 'ছবি (ঐচ্ছিক)', upload: 'image/*' },
  pdf: { k: 'pdf_url', label: 'PDF (ঐচ্ছিক)', upload: 'application/pdf' }
};
const ARTICLE = { article: true, fields: [F.title('আর্টিকেলের শিরোনাম'), F.image, F.pdf], help: 'ভূমিকা লিখুন, তারপর যতটা দরকার উপশিরোনাম যোগ করুন।' };
const TYPES = {
  surah: { name: 'সূরা', cat: 'ayat', help: 'সূরা বেছে নিন। প্রতি লাইনে একটি আয়াত দিন; তিন ঘরের একই নম্বর লাইন মিলে একটি আয়াত হবে।' },
  ayat: { name: 'আয়াত', cat: 'ayat', help: 'একটি আয়াত। সূরার ফোল্ডার নিজে থেকে তৈরি হবে।' },
  dua: { name: 'দোয়া', cat: 'dua', fields: [F.title('দোয়ার নাম (যেমন: ঘুমানোর দোয়া)'), F.arabic, F.pron, F.meaning(true), F.ref, F.audio] },
  ruqyah: { name: 'রুকইয়াহ আর্টিকেল', cat: 'ruqyah', ...ARTICLE },
  protection: { name: 'সুরক্ষার আমল', cat: 'protection', fields: [F.title('আমলের নাম'), F.note('কখন ও কতবার পড়বেন'), F.arabic, F.pron, F.meaning(false), F.ref] },
  hijama: { name: 'হিজামা', cat: 'hijama', ...ARTICLE },
  audio: { name: 'অডিও', table: 'audio_library', fields: [F.title('অডিওর নাম'), { k: 'reciter', label: 'ক্বারী (ঐচ্ছিক)' }, { ...F.audio, label: 'অডিও লিংক বা ফাইল', required: true }] },
  masail: { name: 'মাসআলা', table: 'masail', order: 'created_at', flag: 'is_published', fields: [{ k: 'question', label: 'প্রশ্ন', rows: 2, required: true }, { k: 'answer', label: 'উত্তর', rows: 6, required: true }] },
  misc: { name: 'বিবিধ', cat: 'misc', ...ARTICLE }
};

const key = new URLSearchParams(location.search).get('type');
const type = TYPES[key] ? key : 'dua', T = TYPES[type];
const table = T.table || 'knowledge_items', flag = T.flag || 'is_active';
const form = $('f'), inputs = {};
let root, cats = [], rows = [], editing = null, sections;

async function ok(q) { const { data, error } = await q.select(); if (error || !data?.length) { say('হয়নি (অনুমতি আছে?)' + (error ? ': ' + error.message : '')); return null; } return data; }

function field(f) {
  const label = el('label', f.label), i = el(f.rows ? 'textarea' : f.options ? 'select' : 'input');
  if (f.rows) i.rows = f.rows;
  if (f.ar) { i.lang = 'ar'; i.dir = 'rtl'; }
  if (f.type) i.type = f.type;
  (f.options || []).forEach(([v, t]) => { const o = el('option', t); o.value = v; i.append(o); });
  i.required = !!f.required; i.id = 'in-' + f.k; label.htmlFor = i.id; inputs[f.k] = i; form.append(label, i);
  if (f.upload) form.append(uploader(f, i));
  return i;
}
function uploader(f, target) {
  const pick = el('input'); pick.type = 'file'; pick.accept = f.upload; pick.setAttribute('aria-label', f.label + ' আপলোড');
  pick.onchange = async () => {
    const file = pick.files[0]; if (!file) return;
    if (file.size > 20 * 1024 * 1024) return say('ফাইল ২০ MB-এর বেশি। লিংক ব্যবহার করুন।');
    say('আপলোড হচ্ছে...');
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `library/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from('site-images').upload(path, file, { contentType: file.type });
    if (error) return say('আপলোড হয়নি: ' + error.message);
    target.value = sb.storage.from('site-images').getPublicUrl(path).data.publicUrl; say('আপলোড হয়েছে ✓ এবার সেভ করুন।');
  };
  return pick;
}

/* article: sub-heading + text blocks, stored as "## heading" lines in description */
function addSection(head = '', body = '') {
  const b = el('div', null, 'sec-block'), h = el('input'), t = el('textarea'), rm = el('button', 'এই অংশ সরান', 'del');
  h.placeholder = 'উপশিরোনাম (যেমন: রুকইয়াহ কী?)'; h.value = head; t.rows = 5; t.placeholder = 'লেখা'; t.value = body;
  rm.type = 'button'; rm.onclick = () => b.remove(); b.append(h, t, rm); sections.append(b);
}
const joinArticle = () => [inputs.intro.value.trim(), ...[...sections.children].map(b => {
  const [h, t] = b.querySelectorAll('input,textarea');
  return h.value.trim() ? `## ${h.value.trim()}\n${t.value.trim()}` : t.value.trim();
})].filter(Boolean).join('\n\n');
function splitArticle(text) {
  const [intro, ...parts] = (text || '').split(/^##\s+/m);
  inputs.intro.value = intro.trim(); sections.replaceChildren();
  parts.forEach(p => { const [h, ...rest] = p.split('\n'); addSection(h.trim(), rest.join('\n').trim()); });
}

function surahSelect() {
  field({ k: 'surah', label: 'কোন সূরা?', options: SURAHS.map((n, i) => [i + 1, `${bnum(i + 1)}. ${n}`]), required: true });
}
function build() {
  form.replaceChildren();
  if (type === 'surah') {
    surahSelect(); field({ k: 'from', label: 'কত নম্বর আয়াত থেকে শুরু?', type: 'number', required: true }).value = 1;
    field({ ...F.arabic, rows: 8, label: 'আরবি (প্রতি লাইনে একটি আয়াত)' }); field({ ...F.pron, rows: 8, label: 'বাংলা উচ্চারণ (প্রতি লাইনে একটি)' }); field({ ...F.meaning(true), rows: 8, label: 'বাংলা অর্থ (প্রতি লাইনে একটি)' });
  } else if (type === 'ayat') {
    surahSelect(); field({ k: 'no', label: 'আয়াত নম্বর', type: 'number', required: true });
    [F.arabic, F.pron, F.meaning(true), F.audio].forEach(field);
  } else {
    if (T.cat) {
      const folders = cats.filter(c => c.parent_id === root?.id);
      field({ k: 'folder', label: 'ফোল্ডার (ঐচ্ছিক)', options: [['', 'ফোল্ডার ছাড়া'], ...folders.map(c => [c.id, c.name])] });
      field({ k: 'newfolder', label: 'অথবা নতুন ফোল্ডারের নাম' });
    }
    if (T.article) {
      field(T.fields[0]); field({ k: 'intro', label: 'ভূমিকা / মূল লেখা', rows: 6 });
      sections = el('div'); const add = el('button', '+ উপশিরোনাম যোগ করুন', 'plain'); add.type = 'button'; add.onclick = () => addSection(); form.append(sections, add);
      T.fields.slice(1).forEach(field); field(F.ref);
    } else T.fields.forEach(field);
  }
  const save = el('button', editing ? 'আপডেট করুন' : 'সেভ করুন'), cancel = el('button', 'বাতিল', 'plain');
  cancel.type = 'button'; cancel.hidden = !editing; cancel.onclick = () => { editing = null; build(); };
  form.append(el('div'), save, ' ', cancel);
  $('ft').textContent = (editing ? 'সম্পাদনা: ' : 'নতুন ') + T.name;
}

async function surahFolder(n) {
  const slug = 'surah-' + n;
  const found = cats.find(c => c.slug === slug); if (found) return found.id;
  const made = await ok(sb.from('islamic_categories').insert({ name: 'সূরা ' + SURAHS[n - 1], slug, parent_id: root.id, sort_order: n }));
  if (made) cats.push(made[0]);
  return made?.[0].id;
}
const ayahRow = (folder, n, no, arabic, pronunciation, translation) => ({ category_id: folder, title: 'আয়াত ' + bnum(no), arabic: arabic || null, pronunciation: pronunciation || null, translation: translation || null, reference: `সূরা ${SURAHS[n - 1]}, আয়াত ${bnum(no)}`, sort_order: no });

async function saveAyahs() {
  const n = +inputs.surah.value, lines = k => inputs[k].value.trim().split('\n').map(x => x.trim()).filter(Boolean);
  let list;
  if (type === 'ayat') list = [{ no: +inputs.no.value, a: inputs.arabic.value.trim(), p: inputs.pronunciation.value.trim(), t: inputs.translation.value.trim() }];
  else {
    const a = lines('arabic'), p = lines('pronunciation'), t = lines('translation'), from = +inputs.from.value;
    if ((a.length && a.length !== t.length) || (p.length && p.length !== t.length)) return say(`লাইন মেলেনি: আরবি ${bnum(a.length)}, উচ্চারণ ${bnum(p.length)}, অর্থ ${bnum(t.length)}। সমান করে দিন।`);
    list = t.map((x, i) => ({ no: from + i, a: a[i], p: p[i], t: x }));
  }
  if (!list.length || list.some(x => !(x.no >= 1))) return say('আয়াত নম্বর ও অর্থ দিন।');
  if (!root) return say('"আয়াত" বিভাগ পাওয়া যায়নি।');
  const folder = await surahFolder(n); if (!folder) return;
  const clash = rows.filter(r => r.category_id === folder && r.id !== editing && list.some(x => x.no === r.sort_order));
  if (clash.length && !confirm(`${bnum(clash.length)}টি আয়াত আগে থেকেই আছে। বদলে দেবেন?`)) return;
  for (const x of list) {
    const row = ayahRow(folder, n, x.no, x.a, x.p, x.t), old = editing || clash.find(r => r.sort_order === x.no)?.id;
    if (type === 'ayat') row.audio_url = inputs.audio_url.value.trim() || null;
    if (!(await ok(old ? sb.from(table).update(row).eq('id', old) : sb.from(table).insert(row)))) return;
  }
  return `${bnum(list.length)}টি আয়াত সেভ হয়েছে ✓`;
}
async function saveOne() {
  const row = {};
  for (const f of T.fields) {
    const v = inputs[f.k].value.trim();
    if (f.upload && v && !/^https:\/\//.test(v)) return say('লিংক https:// দিয়ে শুরু হতে হবে');
    row[f.k] = v || null;
  }
  if (T.article) { row.description = joinArticle(); row.reference = inputs.reference.value.trim() || null; if (!row.description && !row.pdf_url) return say('আর্টিকেলের লেখা দিন।'); }
  if (T.cat) {
    if (!root) return say('এই বিভাগটি পাওয়া যায়নি।');
    const name = inputs.newfolder.value.trim();
    let folder = inputs.folder.value || root.id;
    if (name) {
      const made = cats.find(c => c.parent_id === root.id && c.name === name) || (await ok(sb.from('islamic_categories').insert({ name, slug: 'c' + Date.now().toString(36), parent_id: root.id, sort_order: 100 })))?.[0];
      if (!made) return;
      if (!cats.includes(made)) cats.push(made);
      folder = made.id;
    }
    row.category_id = folder;
    if (!editing) row.sort_order = Math.max(0, ...rows.filter(r => r.category_id === folder).map(r => r.sort_order || 0)) + 1;
  }
  return await ok(editing ? sb.from(table).update(row).eq('id', editing) : sb.from(table).insert(row)) ? 'সেভ হয়েছে ✓' : null;
}
form.onsubmit = async e => {
  e.preventDefault(); const btn = e.submitter; btn.disabled = true; say('');
  try {
    const done = await (type === 'surah' || type === 'ayat' ? saveAyahs() : saveOne());
    if (!done) return;
    const keep = inputs.surah?.value;
    editing = null; await load(); build(); if (keep) inputs.surah.value = keep; say(done);
  } finally { btn.disabled = false; }
};

function edit(r) {
  editing = r.id;
  // an existing ayah is always edited one at a time
  if (type === 'surah') return location.href = 'admin-post.html?type=ayat&edit=' + r.id;
  build();
  Object.entries(inputs).forEach(([k, i]) => { if (r[k] != null) i.value = r[k]; });
  if (type === 'ayat') { inputs.surah.value = cats.find(c => c.id === r.category_id)?.slug.split('-')[1] || 1; inputs.no.value = r.sort_order; }
  else if (T.cat) inputs.folder.value = r.category_id === root.id ? '' : r.category_id;
  if (T.article) splitArticle(r.description);
  form.scrollIntoView({ behavior: 'smooth' });
}
function draw() {
  const want = $('q').value.trim().toLowerCase();
  const shown = rows.filter(r => !want || [r.title, r.question, r.reference, r.translation].join(' ').toLowerCase().includes(want));
  $('list').replaceChildren(...shown.slice(0, 200).map(r => {
    const line = el('div', null, 'row'), name = [r.reference && (type === 'ayat' || type === 'surah') ? r.reference : r.title || r.question, r[flag] === false ? '(লুকানো)' : ''].filter(Boolean).join(' ');
    const btn = (t, fn, c) => { const b = el('button', t, c); b.type = 'button'; b.onclick = fn; return b; };
    line.append(el('span', name, 'grow'), btn('সম্পাদনা', () => edit(r), 'plain'),
      btn(r[flag] === false ? 'দেখান' : 'লুকান', async () => { if (await ok(sb.from(table).update({ [flag]: r[flag] === false }).eq('id', r.id))) { await load(); } }, 'plain'),
      btn('মুছুন', async () => { if (confirm('স্থায়ীভাবে মুছবেন?') && await ok(sb.from(table).delete().eq('id', r.id))) { if (editing === r.id) { editing = null; build(); } await load(); } }, 'del'));
    return line;
  }));
  if (!shown.length) $('list').append(el('p', 'এখনো কিছু নেই।'));
}
$('q').oninput = draw;
async function load() {
  if (T.cat) {
    const { data } = await sb.from('islamic_categories').select('id,name,slug,parent_id,sort_order').order('sort_order');
    cats = data || []; root = cats.find(c => c.slug === T.cat);
  }
  let q = sb.from(table).select('*');
  if (T.cat) q = q.in('category_id', cats.filter(c => c.id === root?.id || c.parent_id === root?.id).map(c => c.id));
  const { data, error } = await q.order(T.order || 'sort_order', { ascending: T.order !== 'created_at' });
  if (error) return say('তালিকা আনা যায়নি: ' + error.message);
  rows = data || []; draw();
}

(async () => {
  if (!(await sb.auth.getUser()).data.user) return location.href = 'login.html?next=admin-post.html';
  Object.entries(TYPES).forEach(([k, t]) => { const a = el('a', t.name, k === type ? 'on' : null); a.href = 'admin-post.html?type=' + k; $('types').append(a); });
  $('help').textContent = T.help || '';
  await load(); build();
  const want = new URLSearchParams(location.search).get('edit'), r = rows.find(x => x.id === want);
  if (r) edit(r);
})();

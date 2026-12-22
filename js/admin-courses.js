const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const ST = { pending: 'অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'বাতিল', completed: 'সম্পন্ন' };
let enrolls = [], people = [], courses = [], batches = [], editCourse = null, editBatch = null, filter = 'pending';

// .select() so that a write blocked by the database rules (0 rows, no error) is reported too
async function guard(q) { const { data, error } = await q.select(); if (error || !data?.length) { say('হয়নি (অনুমতি আছে?)' + (error ? ': ' + error.message : '')); return false; } say('সংরক্ষণ হয়েছে ✓'); return true; }
const btn = (label, fn) => { const b = el('button', label, 'btn-s'); b.type = 'button'; b.style.margin = '2px'; b.onclick = fn; return b; };
const badLink = u => u && !/^https:\/\//.test(u);

// the page is split into tabs so only one job is on screen at a time
const CTABS = [['courses', 'সব কোর্স'], ['apply', 'ভর্তির আবেদন'], ['students', 'শিক্ষার্থী'], ['add', '+ নতুন যোগ']];
function showTab(k, waiting) {
  $('ctabs').replaceChildren(...CTABS.map(([t, l]) => { const b = btn(l, () => showTab(t)); b.dataset.t = t; if (t === k) b.classList.add('on'); return b; }));
  document.querySelectorAll('[data-tab]').forEach(x => { x.hidden = x.dataset.tab !== k; });
  badge();
}
let waitingCount = 0;
function badge() { const b = $('ctabs').querySelector('[data-t="apply"]'); if (b && waitingCount) b.textContent = `ভর্তির আবেদন (${waitingCount.toLocaleString('bn-BD')})`; }
function resetCourse() { if (courses.length) $('newcourse').hidden = true; editCourse = null; $('cf').reset(); $('cft').textContent = 'নতুন কোর্স'; $('cgo').textContent = 'কোর্স যোগ করুন'; $('ccancel').hidden = true; }
function resetBatch() { editBatch = null; $('bf').reset(); $('bft').textContent = 'নতুন ব্যাচ'; $('bgo').textContent = 'ব্যাচ যোগ করুন'; $('bcancel').hidden = true; }
$('ccancel').onclick = resetCourse; $('bcancel').onclick = resetBatch;

$('cf').onsubmit = async e => {
  e.preventDefault();
  const url = $('cv').value.trim(); if (badLink(url)) return say('লিংক https:// দিয়ে শুরু হতে হবে');
  const row = { title: $('ct').value, description: $('cd').value, fee_bdt: +$('cfee').value, duration_days: +$('cdays').value || 25, is_published: $('cp').checked };
  // video_url exists only after 06 SQL, so send it only when used
  if (url || (editCourse && editCourse.video_url)) row.video_url = url || null;
  if (await guard(editCourse ? sb.from('courses').update(row).eq('id', editCourse.id) : sb.from('courses').insert({ ...row, slug: 'course-' + Date.now().toString(36) }))) { resetCourse(); load(); }
};
$('bf').onsubmit = async e => {
  e.preventDefault();
  const prev = !editBatch && lastBatch($('bc').value);
  const row = { course_id: $('bc').value, name: $('bn').value, starts_on: $('bd').value || null, seats: +$('bs').value };
  const { data, error } = await (editBatch ? sb.from('batches').update(row).eq('id', editBatch.id) : sb.from('batches').insert(row)).select().single();
  if (error) return say('হয়নি: ' + error.message);
  const link = { batch_id: data.id, note: $('bnote').value };
  if (prev) link.zoom_url = await zoomOf(prev.id);
  if (await guard(sb.from('batch_links').upsert(link))) { resetBatch(); load(); }
};
const zoomOf = async id => (await sb.from('batch_links').select('zoom_url').eq('batch_id', id).maybeSingle()).data?.zoom_url || null;

// make a whole class routine in one go
$('rf').onsubmit = async e => {
  e.preventDefault();
  const zoom = await zoomOf($('rb').value);
  const start = new Date(`${$('rd').value}T${$('rt').value}`), n = +$('rn').value, rows = [];
  for (let d = 0; rows.length < n && d < n * 8; d++) {
    const at = new Date(start); at.setDate(at.getDate() + d);
    if ($('rfri').checked && at.getDay() === 5) continue;
    rows.push({ batch_id: $('rb').value, title: `ক্লাস ${(rows.length + 1).toLocaleString('bn-BD')}`, starts_at: at.toISOString(), zoom_url: zoom || null });
  }
  if (!confirm(`${rows.length}টি ক্লাস রুটিনে যোগ হবে। ঠিক আছে?`)) return;
  if (await guard(sb.from('class_sessions').insert(rows))) e.target.reset();
};

// one form that makes the 25-day course buyable: a published course plus its first batch
const course25 = () => courses.find(c => c.duration_days === 25 && c.is_published) || courses.find(c => c.duration_days === 25);
const buyable = () => courses.some(c => c.duration_days === 25 && c.is_published && batches.some(b => b.course_id === c.id));
$('qf').onsubmit = async e => {
  e.preventDefault(); $('qgo').disabled = true;
  try {
    const fee = +$('qfee').value, old = course25();
    let id = old?.id;
    if (old) { if (!(await guard(sb.from('courses').update({ is_published: true, fee_bdt: fee }).eq('id', id)))) return; }
    else {
      const { data: ps } = await sb.from('site_settings').select('key,value').in('key', ['course25_title', 'course25_intro']);
      const s = Object.fromEntries((ps || []).map(r => [r.key, r.value]));
      const { data, error } = await sb.from('courses').insert({ title: s.course25_title || '২৫ দিনের বিশেষ রুকইয়াহ কোর্স', description: s.course25_intro || '', fee_bdt: fee, duration_days: 25, is_published: true, slug: 'course-' + Date.now().toString(36) }).select().single();
      if (error) return say('হয়নি: ' + error.message);
      id = data.id;
    }
    if (!batches.some(b => b.course_id === id) && !(await guard(sb.from('batches').insert({ course_id: id, name: 'ব্যাচ ০১', starts_on: $('qdate').value, seats: +$('qseats').value })))) return load();
    await load(); say('কোর্স চালু হয়েছে ✓ এখন ওয়েবসাইট থেকে ভর্তি হওয়া যাবে।');
  } finally { $('qgo').disabled = false; }
};

async function load() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return location.href = 'login.html?next=admin-courses.html';
  const res = await Promise.all([sb.from('courses').select('*').order('created_at'), sb.from('batches').select('*')]);
  courses = res[0].data || []; batches = res[1].data || [];
  const main = mainCourse(courses, batches), one = main ? [main] : [];
  $('newcourse').hidden = !!main && !editCourse;
  $('bc').replaceChildren(...one.map(c => { const o = el('option', c.title); o.value = c.id; return o; }));
  $('rb').replaceChildren(...batches.map(b => { const o = el('option', `${courses.find(c => c.id === b.course_id)?.title || ''} — ${b.name}`); o.value = b.id; return o; }));
  $('quick').hidden = buyable();
  $('nbc').replaceChildren(...one.map(c => { const o = el('option', c.title); o.value = c.id; return o; })); suggestNext();
  $('sb2').replaceChildren(...batches.map(b => { const o = el('option', `${courses.find(c => c.id === b.course_id)?.title || ''} — ${b.name}`); o.value = b.id; return o; }));
  if (course25() && !$('qfee').value) $('qfee').value = course25().fee_bdt;
  await loadEnrollments();
  const [{ data: ls }] = await Promise.all([sb.from('lessons').select('id,course_id')]);
  drawCourses(ls || []);
}

function drawCourses(lessons) {
  const box = $('clist'); box.replaceChildren();
  const bn = n => n.toLocaleString('bn-BD');
  if (!courses.length) box.append(el('p', 'এখনো কোনো কোর্স নেই। "+ নতুন যোগ" থেকে যোগ করুন।'));
  const main = mainCourse(courses, batches);
  const extra = courses.filter(c => c !== main && (batches.some(b => b.course_id === c.id) || enrolls.some(x => x.course_id === c.id)));
  (main ? [main] : []).forEach(c => {
    const card = el('div', null, 'card course'), mine = enrolls.filter(x => x.course_id === c.id), bs = batches.filter(b => b.course_id === c.id);
    const n = lessons.filter(l => l.course_id === c.id).length, total = c.duration_days || 0;
    const top = el('div', null, 'chead'); top.append(el('h3', c.title), el('span', c.is_published ? 'ওয়েবে আছে' : 'লুকানো', 'pill' + (c.is_published ? ' ok' : '')));
    const stats = el('div', null, 'mini4');
    [['শিক্ষার্থী', mine.filter(x => x.status === 'approved' || x.status === 'completed').length], ['অপেক্ষায়', mine.filter(x => x.status === 'pending').length], ['ক্লাস', n], ['ব্যাচ', bs.length]]
      .forEach(([t, v]) => { const s = el('span', t); s.prepend(el('b', bn(v))); stats.append(s); });
    const bar = el('div', null, 'prog'), fill = el('i'); fill.style.width = total ? Math.min(100, n / total * 100) + '%' : '0'; bar.append(fill);
    const lessonsLink = el('a', 'ভিডিও, PDF, অ্যাসাইনমেন্ট', 'btn-s'); lessonsLink.href = 'admin-lessons.html?course=' + c.id;
    const view = el('a', 'পেজ দেখুন', 'btn-s'); view.href = 'courses.html';
    const acts = el('div', null, 'cacts');
    acts.append(lessonsLink, extra.length ? btn('অন্য কোর্স এখানে মেশান', () => mergeInto(c)) : '', btn('পরের ব্যাচ', () => { showTab('add'); $('nbc').value = c.id; suggestNext(); $('nb').scrollIntoView({ behavior: 'smooth' }); }), btn('রুটিন', () => { showTab('add'); if (bs[0]) $('rb').value = bs[0].id; $('rf').scrollIntoView({ behavior: 'smooth' }); }), btn('সম্পাদনা', () => {
      editCourse = c; $('newcourse').hidden = false; $('ct').value = c.title; $('cd').value = c.description || ''; $('cv').value = c.video_url || ''; $('cfee').value = c.fee_bdt; $('cdays').value = c.duration_days; $('cp').checked = c.is_published;
      $('cft').textContent = 'কোর্স সম্পাদনা'; $('cgo').textContent = 'আপডেট করুন'; $('ccancel').hidden = false; showTab('add'); $('cf').scrollIntoView({ behavior: 'smooth' });
    }), btn(c.is_published ? 'লুকান' : 'প্রকাশ করুন', async () => { if (await guard(sb.from('courses').update({ is_published: !c.is_published }).eq('id', c.id))) load(); }), view);
    card.append(top, el('small', `ফি ৳${c.fee_bdt} · ${bn(total)} দিন`), stats, bar, zoomForm(bs), groupForm(c), acts);
    bs.forEach(b => {
      const line = el('div', null, 'row bline'); line.append(el('span', `${b.name} · শুরু ${b.starts_on || '—'} · আসন ${b.seats}`), btn('বদলান', async () => {
        const { data: L } = await sb.from('batch_links').select('*').eq('batch_id', b.id).maybeSingle();
        editBatch = b; $('bc').value = b.course_id; $('bn').value = b.name; $('bd').value = b.starts_on || ''; $('bs').value = b.seats; $('bnote').value = L?.note || '';
        $('bft').textContent = 'ব্যাচ সম্পাদনা'; $('bgo').textContent = 'আপডেট করুন'; $('bcancel').hidden = false; showTab('add'); $('bf').scrollIntoView({ behavior: 'smooth' });
      }));
      card.append(line);
    });
    box.append(card);
  });
  if (extra.length) box.append(el('p', 'hint', `আরও ${bn(extra.length)}টি পুরোনো কোর্সে ব্যাচ বা শিক্ষার্থী আছে (${extra.map(c => c.title).join(', ')})। ওয়েবসাইটে দেখাচ্ছে না। "অন্য কোর্স এখানে মেশান" চাপলে সব এই কোর্সে চলে আসবে।`));
}

// one Zoom link for the course: saved for every batch and for the classes still to come
function zoomForm(bs) {
  const f = el('form'), label = el('label', 'এই কোর্সের Zoom লিংক'), input = el('input'), save = el('button', 'Zoom লিংক সেভ করুন');
  input.type = 'url'; input.required = true; input.placeholder = 'https://zoom.us/j/...'; input.id = label.htmlFor = 'czoom'; f.append(label, input, save);
  const last = [...bs].sort((a, b) => (a.starts_on || '').localeCompare(b.starts_on || '')).pop();
  if (last) sb.from('batch_links').select('zoom_url').eq('batch_id', last.id).maybeSingle().then(({ data }) => { if (!input.value) input.value = data?.zoom_url || ''; });
  f.onsubmit = async e => {
    e.preventDefault();
    const url = input.value.trim(); if (badLink(url)) return say('Zoom লিংক https:// দিয়ে শুরু হতে হবে');
    if (!bs.length) return say('আগে একটি ব্যাচ যোগ করুন।');
    const ids = bs.map(b => b.id);
    if (!(await guard(sb.from('batch_links').upsert(ids.map(batch_id => ({ batch_id, zoom_url: url })))))) return;
    const { error } = await sb.from('class_sessions').update({ zoom_url: url }).in('batch_id', ids).gte('starts_at', new Date(Date.now() - 3 * 36e5).toISOString());
    say(error ? 'রুটিনের লিংক বদলায়নি: ' + error.message : 'Zoom লিংক সেভ হয়েছে ✓');
  };
  return f;
}

// optional WhatsApp / Messenger ... links shown to enrolled students; an empty box removes the link
const GKINDS = [['whatsapp', 'WhatsApp গ্রুপ'], ['messenger', 'Messenger গ্রুপ'], ['telegram', 'Telegram গ্রুপ'], ['facebook', 'Facebook গ্রুপ'], ['other', 'অন্য লিংক']];
function groupForm(c) {
  const box = el('details'), f = el('form'), save = el('button', 'গ্রুপ লিংক সেভ করুন');
  box.append(el('summary', 'WhatsApp / Messenger গ্রুপ লিংক (ঐচ্ছিক)'), f);
  const inputs = GKINDS.map(([kind, name]) => { const l = el('label', name), i = el('input'); i.type = 'url'; i.placeholder = 'https://...'; i.id = l.htmlFor = 'g-' + kind; f.append(l, i); return [kind, i]; });
  f.append(save); save.disabled = true;
  sb.from('course_links').select('*').eq('course_id', c.id).then(({ data, error }) => {
    if (error) return f.prepend(el('p', 'আগে Supabase-এ 11_course_system.sql ফাইলটি run করুন।', 'err'));
    (data || []).forEach(r => { const hit = inputs.find(x => x[0] === r.kind); if (hit) hit[1].value = r.url; });
    save.disabled = false;
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const set = inputs.filter(([, i]) => i.value.trim()), none = inputs.filter(([, i]) => !i.value.trim()).map(x => x[0]);
    if (set.some(([, i]) => badLink(i.value.trim()))) return say('লিংক https:// দিয়ে শুরু হতে হবে');
    if (set.length && !(await guard(sb.from('course_links').upsert(set.map(([kind, i]) => ({ course_id: c.id, kind, url: i.value.trim() })), { onConflict: 'course_id,kind' })))) return;
    if (none.length) { const { error } = await sb.from('course_links').delete().eq('course_id', c.id).in('kind', none); if (error) return say('হয়নি: ' + error.message); }
    say('গ্রুপ লিংক সেভ হয়েছে ✓');
  };
  return box;
}

// the next batch of the same course: copies Zoom link, note and the class routine, shifted to the new start date
const lastBatch = id => batches.filter(b => b.course_id === id).sort((a, b) => (a.starts_on || '').localeCompare(b.starts_on || '')).pop();
function suggestNext() {
  const c = courses.find(x => x.id === $('nbc').value), last = c && lastBatch(c.id); if (!last) return;
  const d = new Date(last.starts_on || Date.now()); d.setDate(d.getDate() + (c.duration_days || 25));
  $('nbd').value = d.toISOString().slice(0, 10); $('nbs').value = last.seats;
}
$('nbc').onchange = suggestNext;
$('nb').onsubmit = async e => {
  e.preventDefault(); $('nbgo').disabled = true;
  try {
    const c = courses.find(x => x.id === $('nbc').value), last = lastBatch(c.id), start = $('nbd').value;
    const n = batches.filter(b => b.course_id === c.id).length + 1;
    const { data: nb, error } = await sb.from('batches').insert({ course_id: c.id, name: 'ব্যাচ ' + n.toLocaleString('bn-BD', { minimumIntegerDigits: 2 }), starts_on: start, seats: +$('nbs').value }).select().single();
    if (error) return say('হয়নি: ' + error.message);
    if (last) {
      const { data: L } = await sb.from('batch_links').select('*').eq('batch_id', last.id).maybeSingle();
      if (L) await guard(sb.from('batch_links').upsert({ batch_id: nb.id, zoom_url: L.zoom_url, note: L.note }));
      if ($('nbr').checked && last.starts_on) {
        const { data: cs } = await sb.from('class_sessions').select('*').eq('batch_id', last.id).order('starts_at');
        const shift = new Date(start) - new Date(last.starts_on);
        if (cs?.length) await guard(sb.from('class_sessions').insert(cs.map(x => ({ batch_id: nb.id, title: x.title, zoom_url: x.zoom_url, starts_at: new Date(new Date(x.starts_at).getTime() + shift).toISOString() }))));
      }
    }
    say(`${nb.name} চালু হয়েছে ✓ ওয়েবসাইটে ভর্তি খুলেছে।`); await load(); showTab('courses');
  } finally { $('nbgo').disabled = false; }
};

// two courses that should be one: move batches, students and (if this one has none) lessons into the chosen course, then hide the other
async function mergeInto(target) {
  const others = courses.filter(x => x.id !== target.id && (batches.some(b => b.course_id === x.id) || enrolls.some(e => e.course_id === x.id)));
  const pick = prompt('কোন কোর্সটি "' + target.title + '"-এর ভেতরে মেশাবেন? নম্বর লিখুন:\n' + others.map((x, i) => `${i + 1}. ${x.title} (${batches.filter(b => b.course_id === x.id).length}টি ব্যাচ)`).join('\n'));
  const src = others[(+pick || 0) - 1]; if (!src) return;
  if (!confirm(`"${src.title}"-এর সব ব্যাচ ও শিক্ষার্থী "${target.title}"-এ চলে আসবে, আর "${src.title}" লুকানো হবে। ঠিক আছে?`)) return;
  const { count } = await sb.from('lessons').select('id', { count: 'exact', head: true }).eq('course_id', target.id);
  for (const t of ['batches', 'enrollments']) if (!(await guard(sb.from(t).update({ course_id: target.id }).eq('course_id', src.id)))) return load();
  if (!count) await sb.from('lessons').update({ course_id: target.id }).eq('course_id', src.id);
  await sb.from('courses').update({ is_published: false }).eq('id', src.id);
  say('মেশানো হয়েছে ✓ সব এখন এক কোর্সের ভেতরে।'); load();
}

// every registered person with the courses they are in
function drawStudents() {
  const q = $('sq').value.trim().toLowerCase(), box = $('slist'); box.replaceChildren();
  const list = people.filter(p => !q || `${p.full_name || ''} ${p.phone || ''}`.toLowerCase().includes(q));
  if (!list.length) box.append(el('p', 'কাউকে পাওয়া যায়নি।'));
  list.slice(0, 100).forEach(p => {
    const item = el('div', null, 'stu'); item.append(el('b', p.full_name || '(নাম নেই)'), el('small', p.phone || ''));
    enrolls.filter(x => x.user_id === p.id).forEach(x => {
      const line = el('div', null, 'row bline');
      line.append(el('span', `${courses.find(c => c.id === x.course_id)?.title || ''} · ${ST[x.status] || x.status}`),
        x.status === 'approved' ? btn('বন্ধ করুন', () => decide(x, null, 'rejected')) : btn('চালু করুন', () => decide(x, null, 'approved')));
      item.append(line);
    });
    box.append(item);
  });
}
$('sq').oninput = drawStudents;
$('sf').onsubmit = async e => {
  e.preventDefault();
  const user_id = $('su').value, b = batches.find(x => x.id === $('sb2').value); if (!b) return say('আগে একটি ব্যাচ যোগ করুন।');
  const old = enrolls.find(x => x.user_id === user_id && x.batch_id === b.id);
  if (await guard(old ? sb.from('enrollments').update({ status: 'approved' }).eq('id', old.id) : sb.from('enrollments').insert({ user_id, course_id: b.course_id, batch_id: b.id, status: 'approved' }))) load();
};

// one button confirms the student and the money together
async function decide(x, payment, status) {
  if (status === 'rejected' && !confirm('এই আবেদন বাতিল করবেন?')) return;
  if (!(await guard(sb.from('enrollments').update({ status }).eq('id', x.id)))) return;
  if (payment) await guard(sb.from('payments').update({ status: status === 'rejected' ? 'failed' : 'paid' }).eq('id', payment.id));
  load();
}

async function loadEnrollments() {
  const { data: en } = await sb.from('enrollments').select('*').order('created_at', { ascending: false });
  const [{ data: pr }, { data: pay }] = await Promise.all([
    sb.from('profiles').select('id,full_name,phone'),
    sb.from('payments').select('*').eq('purpose', 'course').order('created_at', { ascending: false })]);
  enrolls = en || []; people = pr || [];
  waitingCount = enrolls.filter(x => x.status === 'pending').length; badge();
  $('su').replaceChildren(...people.map(p => { const o = el('option', `${p.full_name || '(নাম নেই)'} ${p.phone || ''}`); o.value = p.id; return o; }));
  drawStudents();
  $('tabs').replaceChildren(...[['pending', 'অপেক্ষায়'], ['approved', 'অনুমোদিত'], ['completed', 'সম্পন্ন'], ['rejected', 'বাতিল']].map(([k, label]) => {
    const b = btn(`${label} (${(en || []).filter(x => x.status === k).length.toLocaleString('bn-BD')})`, () => { filter = k; loadEnrollments(); });
    if (k === filter) b.classList.add('on'); return b;
  }));
  const tb = $('en'); tb.innerHTML = '<tr><th>শিক্ষার্থী</th><th>কোর্স/ব্যাচ</th><th>পেমেন্ট</th><th>কাজ</th></tr>';
  const shown = (en || []).filter(x => x.status === filter);
  if (!shown.length) { const tr = el('tr'), td = el('td', 'এই তালিকায় কেউ নেই।'); td.colSpan = 4; tr.append(td); tb.append(tr); }
  shown.forEach(x => {
    const p = (pr || []).find(i => i.id === x.user_id) || {}, py = (pay || []).find(i => i.ref_id === x.id);
    const tr = el('tr');
    tr.append(el('td', `${p.full_name || '—'}\n${p.phone || ''}`, 'pre'),
      el('td', `${courses.find(c => c.id === x.course_id)?.title || ''} / ${batches.find(b => b.id === x.batch_id)?.name || ''}`),
      el('td', py ? `৳${py.amount_bdt} · ${py.method} · ${py.trx_id} · ${py.status === 'paid' ? 'পরিশোধিত' : 'যাচাই বাকি'}` : '—'));
    const td = el('td');
    if (x.status === 'pending' || x.status === 'rejected') td.append(btn('✓ নিশ্চিত করুন', () => decide(x, py, 'approved')));
    if (x.status === 'pending') td.append(btn('বাতিল', () => decide(x, py, 'rejected')));
    if (x.status === 'approved') td.append(btn('কোর্স সম্পন্ন', () => decide(x, null, 'completed')), btn('ভর্তি বাতিল', () => decide(x, null, 'rejected')));
    tr.append(td); tb.append(tr);
  });
}
showTab('courses');
load();

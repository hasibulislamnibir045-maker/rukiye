const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const ST = { pending: 'অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'বাতিল', completed: 'সম্পন্ন' };
let courses = [], batches = [], editCourse = null, editBatch = null, filter = 'pending';

// .select() so that a write blocked by the database rules (0 rows, no error) is reported too
async function guard(q) { const { data, error } = await q.select(); if (error || !data?.length) { say('হয়নি (অনুমতি আছে?)' + (error ? ': ' + error.message : '')); return false; } say('সংরক্ষণ হয়েছে ✓'); return true; }
const btn = (label, fn) => { const b = el('button', label, 'btn-s'); b.type = 'button'; b.style.margin = '2px'; b.onclick = fn; return b; };
const badLink = u => u && !/^https:\/\//.test(u);

function resetCourse() { editCourse = null; $('cf').reset(); $('cft').textContent = 'নতুন কোর্স'; $('cgo').textContent = 'কোর্স যোগ করুন'; $('ccancel').hidden = true; }
function resetBatch() { editBatch = null; $('bf').reset(); $('bft').textContent = 'নতুন ব্যাচ (Zoom লিংকসহ)'; $('bgo').textContent = 'ব্যাচ যোগ করুন'; $('bcancel').hidden = true; }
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
  const zoom = $('bz').value.trim(); if (badLink(zoom)) return say('Zoom লিংক https:// দিয়ে শুরু হতে হবে');
  const row = { course_id: $('bc').value, name: $('bn').value, starts_on: $('bd').value || null, seats: +$('bs').value };
  const { data, error } = await (editBatch ? sb.from('batches').update(row).eq('id', editBatch.id) : sb.from('batches').insert(row)).select().single();
  if (error) return say('হয়নি: ' + error.message);
  if (await guard(sb.from('batch_links').upsert({ batch_id: data.id, zoom_url: zoom, note: $('bnote').value }))) { resetBatch(); load(); }
};
// make a whole class routine in one go
$('rf').onsubmit = async e => {
  e.preventDefault();
  const zoom = $('rz').value.trim(); if (badLink(zoom)) return say('Zoom লিংক https:// দিয়ে শুরু হতে হবে');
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
  $('bc').replaceChildren(...courses.map(c => { const o = el('option', c.title); o.value = c.id; return o; }));
  $('rb').replaceChildren(...batches.map(b => { const o = el('option', `${courses.find(c => c.id === b.course_id)?.title || ''} — ${b.name}`); o.value = b.id; return o; }));
  $('quick').hidden = buyable();
  if (course25() && !$('qfee').value) $('qfee').value = course25().fee_bdt;
  const box = $('clist'); box.replaceChildren();
  if (!courses.length) box.append(el('p', 'এখনো কোনো কোর্স নেই।'));
  courses.forEach(c => {
    const r = el('div', null, 'row'); r.append(el('b', `${c.title} (৳${c.fee_bdt}) — ${c.is_published ? 'প্রকাশিত' : 'খসড়া'}`));
    const lessons = el('a', 'ক্লাস ও PDF', 'btn-s'); lessons.href = 'admin-lessons.html?course=' + c.id;
    r.append(btn('সম্পাদনা', () => {
      editCourse = c; $('ct').value = c.title; $('cd').value = c.description || ''; $('cv').value = c.video_url || ''; $('cfee').value = c.fee_bdt; $('cdays').value = c.duration_days; $('cp').checked = c.is_published;
      $('cft').textContent = 'কোর্স সম্পাদনা'; $('cgo').textContent = 'আপডেট করুন'; $('ccancel').hidden = false; $('cf').scrollIntoView({ behavior: 'smooth' });
    }), btn(c.is_published ? 'লুকান' : 'প্রকাশ করুন', async () => { if (await guard(sb.from('courses').update({ is_published: !c.is_published }).eq('id', c.id))) load(); }), lessons);
    box.append(r);
    batches.filter(b => b.course_id === c.id).forEach(b => {
      const line = el('div', null, 'row'); line.append(el('span', `↳ ${b.name} · শুরু ${b.starts_on || '—'} · আসন ${b.seats}`), btn('ব্যাচ সম্পাদনা', async () => {
        const { data: L } = await sb.from('batch_links').select('*').eq('batch_id', b.id).maybeSingle();
        editBatch = b; $('bc').value = b.course_id; $('bn').value = b.name; $('bd').value = b.starts_on || ''; $('bs').value = b.seats; $('bz').value = L?.zoom_url || ''; $('bnote').value = L?.note || '';
        $('bft').textContent = 'ব্যাচ সম্পাদনা'; $('bgo').textContent = 'আপডেট করুন'; $('bcancel').hidden = false; $('bf').scrollIntoView({ behavior: 'smooth' });
      }));
      box.append(line);
    });
  });
  loadEnrollments();
}

// one button confirms the student and the money together
async function decide(x, payment, status) {
  if (status === 'rejected' && !confirm('এই আবেদন বাতিল করবেন?')) return;
  if (!(await guard(sb.from('enrollments').update({ status }).eq('id', x.id)))) return;
  if (payment) await guard(sb.from('payments').update({ status: status === 'rejected' ? 'failed' : 'paid' }).eq('id', payment.id));
  load();
}

async function loadEnrollments() {
  const { data: en } = await sb.from('enrollments').select('*').order('created_at', { ascending: false });
  const ids = [...new Set((en || []).map(x => x.user_id))];
  const [{ data: pr }, { data: pay }] = await Promise.all([
    sb.from('profiles').select('id,full_name,phone').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
    sb.from('payments').select('*').eq('purpose', 'course').order('created_at', { ascending: false })]);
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
load();

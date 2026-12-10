const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const ST = { pending: 'অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'বাতিল', completed: 'সম্পন্ন' };

async function guard(p) { const { error } = await p; if (error) { say('হয়নি (অনুমতি আছে?): ' + error.message); return false; } say(''); return true; }

$('cf').onsubmit = async e => {
  e.preventDefault();
  if (await guard(sb.from('courses').insert({ title: $('ct').value, slug: 'course-' + Date.now().toString(36), description: $('cd').value,
    fee_bdt: +$('cfee').value, duration_days: +$('cdays').value || 25, is_published: $('cp').checked, ...($('cv').value.trim() && { video_url: $('cv').value.trim() }) }))) { e.target.reset(); load(); }
};
$('bf').onsubmit = async e => {
  e.preventDefault();
  const { data, error } = await sb.from('batches').insert({ course_id: $('bc').value, name: $('bn').value, starts_on: $('bd').value || null, seats: +$('bs').value }).select().single();
  if (error) return say('হয়নি: ' + error.message);
  if (await guard(sb.from('batch_links').upsert({ batch_id: data.id, zoom_url: $('bz').value, note: $('bnote').value }))) { e.target.reset(); load(); }
};

async function load() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return location.href = 'login.html?next=admin-courses.html';
  const [{ data: courses }, { data: batches }] = await Promise.all([sb.from('courses').select('*').order('created_at'), sb.from('batches').select('*')]);
  $('bc').innerHTML = ''; (courses || []).forEach(c => { const o = el('option', c.title); o.value = c.id; $('bc').append(o); });
  const box = $('clist'); box.innerHTML = '';
  (courses || []).forEach(c => {
    const r = el('div', null, 'row'); r.append(el('b', `${c.title} (৳${c.fee_bdt}) — ${c.is_published ? 'প্রকাশিত' : 'খসড়া'}`));
    const t = el('button', c.is_published ? 'লুকান' : 'প্রকাশ করুন'); t.onclick = async () => { if (await guard(sb.from('courses').update({ is_published: !c.is_published }).eq('id', c.id))) load(); };
    const v = el('button', c.video_url ? 'ভিডিও বদলান' : 'ভিডিও লিংক দিন'); v.onclick = async () => {
      const url = prompt('ভিডিও লিংক (https://...) — খালি রাখলে ভিডিও সরে যাবে', c.video_url || '');
      if (url === null) return;
      if (url.trim() && !/^https:\/\//.test(url.trim())) return say('লিংক https:// দিয়ে শুরু হতে হবে');
      if (await guard(sb.from('courses').update({ video_url: url.trim() || null }).eq('id', c.id))) load();
    };
    r.append(t, v); box.append(r);
    (batches || []).filter(b => b.course_id === c.id).forEach(b => box.append(el('div', `   ↳ ${b.name} · শুরু ${b.starts_on || '—'} · আসন ${b.seats}`)));
  });
  loadEnrollments(courses || [], batches || []);
}

async function loadEnrollments(courses, batches) {
  const { data: en } = await sb.from('enrollments').select('*').order('created_at', { ascending: false });
  const ids = [...new Set((en || []).map(x => x.user_id))];
  const [{ data: pr }, { data: pay }] = await Promise.all([
    sb.from('profiles').select('id,full_name,phone').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
    sb.from('payments').select('*').eq('purpose', 'course')]);
  const tb = $('en'); tb.innerHTML = '<tr><th>শিক্ষার্থী</th><th>কোর্স/ব্যাচ</th><th>পেমেন্ট</th><th>অবস্থা</th><th>কাজ</th></tr>';
  (en || []).forEach(x => {
    const p = (pr || []).find(i => i.id === x.user_id) || {}, py = (pay || []).find(i => i.ref_id === x.id);
    const tr = el('tr');
    tr.append(el('td', `${p.full_name || '—'}\n${p.phone || ''}`),
      el('td', `${(courses.find(c => c.id === x.course_id) || {}).title || ''} / ${(batches.find(b => b.id === x.batch_id) || {}).name || ''}`),
      el('td', py ? `${py.method} · ${py.trx_id} · ${py.status === 'paid' ? 'পরিশোধিত' : 'যাচাই বাকি'}` : '—'), el('td', ST[x.status]));
    const td = el('td');
    [['approved', 'অনুমোদন'], ['rejected', 'বাতিল'], ['completed', 'সম্পন্ন']].forEach(([s, l]) => {
      const b = el('button', l, 'btn-s'); b.style.margin = '2px'; b.onclick = async () => { if (await guard(sb.from('enrollments').update({ status: s }).eq('id', x.id))) load(); }; td.append(b); });
    if (py && py.status !== 'paid') { const b = el('button', 'পেমেন্ট নিশ্চিত', 'btn-s'); b.style.margin = '2px'; b.onclick = async () => { if (await guard(sb.from('payments').update({ status: 'paid' }).eq('id', py.id))) load(); }; td.append(b); }
    tr.append(td); tb.append(tr);
  });
}
load();

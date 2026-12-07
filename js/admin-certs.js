const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
let me, rows = [];
async function ok(p) { const { error } = await p; if (error) { say('হয়নি (অনুমতি আছে?): ' + error.message); return false; } say(''); return true; }
(async () => {
  me = (await sb.auth.getUser()).data.user; if (!me) return location.href = 'login.html?next=admin-certs.html';
  const { data: b } = await sb.from('batches').select('id,name,course_id,starts_on');
  (b || []).forEach(x => { const o = el('option', `${x.name} (শুরু: ${x.starts_on || '—'})`); o.value = x.id; o.dataset.course = x.course_id; o.dataset.start = x.starts_on || ''; $('b').append(o); });
  $('b').onchange = load; load();
})();
async function load() {
  const o = $('b').selectedOptions[0]; if (!o) return;
  const { data: en } = await sb.from('enrollments').select('*').eq('batch_id', o.value).in('status', ['approved', 'completed']);
  const ids = (en || []).map(x => x.user_id), eids = (en || []).map(x => x.id), none = ['00000000-0000-0000-0000-000000000000'];
  const [{ data: pr }, { data: ce }, { data: ls }] = await Promise.all([
    sb.from('profiles').select('id,full_name,phone').in('id', ids.length ? ids : none),
    sb.from('certificates').select('*').in('enrollment_id', eids.length ? eids : none),
    sb.from('lessons').select('id').eq('course_id', o.dataset.course)]);
  const lid = (ls || []).map(x => x.id);
  const { data: pg } = lid.length ? await sb.from('lesson_progress').select('user_id,lesson_id').in('lesson_id', lid) : { data: [] };
  const days = o.dataset.start ? Math.floor((Date.now() - new Date(o.dataset.start)) / 864e5) + 1 : null;
  rows = (en || []).map(x => ({ x, p: (pr || []).find(i => i.id === x.user_id) || {}, c: (ce || []).find(i => i.enrollment_id === x.id), n: (pg || []).filter(i => i.user_id === x.user_id).length, total: lid.length }));
  const t = $('t'); t.innerHTML = `<tr><th>শিক্ষার্থী</th><th>ক্লাস সম্পন্ন (ব্যাচের ${days ? days + 'তম দিন' : 'তারিখ নেই'})</th><th>সার্টিফিকেট</th><th>কাজ</th></tr>`;
  rows.forEach(r => {
    const tr = el('tr'); tr.append(el('td', `${r.p.full_name || '—'} ${r.p.phone || ''}`), el('td', `${r.n} / ${r.total}`),
      el('td', r.c ? (r.c.blocked ? 'ব্লক করা' : 'দেওয়া হয়েছে: ' + r.c.code) : 'দেওয়া হয়নি'));
    const td = el('td'), add = (l, f) => { const b = el('button', l, 'btn-s'); b.style.margin = '2px'; b.onclick = f; td.append(b); };
    if (!r.c || r.c.blocked) add('সার্টিফিকেট দিন', () => issue(r)); if (!r.c?.blocked) add('ব্লক', () => block(r)); if (r.c && !r.c.blocked) { const a = el('a', 'দেখুন'); a.href = 'cert.html?code=' + r.c.code; a.target = '_blank'; td.append(a); }
    tr.append(td); t.append(tr);
  });
}
async function issue(r) { if (await ok(sb.from('certificates').upsert({ enrollment_id: r.x.id, approved_by: me.id, blocked: false }, { onConflict: 'enrollment_id' }))) { await sb.from('enrollments').update({ status: 'completed' }).eq('id', r.x.id); load(); } }
async function block(r) { if (await ok(sb.from('certificates').upsert({ enrollment_id: r.x.id, approved_by: me.id, blocked: true }, { onConflict: 'enrollment_id' }))) load(); }
$('all').onclick = async () => {
  const list = rows.filter(r => !r.c?.blocked && !r.c); if (!list.length) return say('সবাই ইতিমধ্যে পেয়েছেন বা কেউ নেই।');
  if (!confirm(list.length + ' জনকে সার্টিফিকেট দেবেন?')) return;
  if (await ok(sb.from('certificates').insert(list.map(r => ({ enrollment_id: r.x.id, approved_by: me.id }))))) { await sb.from('enrollments').update({ status: 'completed' }).in('id', list.map(r => r.x.id)); load(); }
};

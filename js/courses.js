const $ = id => document.getElementById(id);
const ST = { pending: 'অনুমোদনের অপেক্ষায়', approved: 'ভর্তি অনুমোদিত ✓', rejected: 'বাতিল', completed: 'কোর্স সম্পন্ন' };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let user, picked, pay = {};

(async () => {
  user = (await sb.auth.getUser()).data.user;
  const [{ data: courses }, { data: batches }] = await Promise.all([
    sb.from('courses').select('*').eq('is_published', true), sb.from('batches').select('*')]);
  const mine = user ? (await sb.from('enrollments').select('*').eq('user_id', user.id)).data || [] : [];
  const main = mainCourse(courses, batches);
  const list = $('list');
  const { data: ps } = await sb.from('site_settings').select('key,value').in('key', ['pay_bkash', 'pay_nagad', 'pay_note']);
  pay = Object.fromEntries((ps || []).map(r => [r.key, r.value]));
  if (!courses?.length) {
    const box = el('div', 'card'), a = el('a', 'btn fill', 'ভর্তি সম্পর্কে যোগাযোগ করুন'); a.href = 'appointment.html?service=' + encodeURIComponent('২৫ দিনের কোর্স');
    box.append(el('h3', null, '২৫ দিনের বিশেষ কোর্স'), el('p', null, 'অনলাইন ভর্তি শিগগিরই খুলবে ইনশাআল্লাহ।'), a); list.append(box);
  }
  // the admin sees why nothing can be bought, with a way to fix it
  const open25 = (courses || []).some(c => c.duration_days === 25 && (batches || []).some(b => b.course_id === c.id));
  if (user && !open25 && (await sb.rpc('has_role', { r: 'super_admin' })).data === true) {
    const a = el('a', 'btn fill', 'অ্যাডমিন: ২৫ দিনের কোর্স চালু করুন →'); a.href = 'admin-courses.html'; list.before(a);
  }
  for (const c of main ? [main] : []) {
    const card = el('div', 'card');
    card.append(el('h3', null, c.title), el('p', 'pre', c.description || ''), el('p', null, `ফি: ৳${c.fee_bdt} · ${c.duration_days} দিনের কোর্স`));
    if (c.video_url) {
      const box = el('div', 'course-video' + (fbReel(c.video_url) ? ' reel' : ''));
      box.append(fbVideo(c.video_url) ? fbFrame(c.video_url) : embedNode(c.video_url));
      card.querySelector('h3').after(box);
    }
    const ended = b => b.starts_on && new Date(b.starts_on).getTime() + (c.duration_days || 25) * 864e5 < Date.now();
    const mineIn = b => mine.some(m => m.batch_id === b.id);
    for (const b of (batches || []).filter(x => x.course_id === c.id && (!ended(x) || mineIn(x))).sort((p, q) => (p.starts_on || '').localeCompare(q.starts_on || ''))) {
      const { data: left } = await sb.rpc('batch_open_seats', { b: b.id });
      const row = el('div', 'row');
      row.append(el('span', null, `${b.name} · শুরু: ${b.starts_on || '—'} · খালি আসন: ${left}`));
      const e = mine.find(m => m.batch_id === b.id);
      if (e) {
        row.append(el('b', null, ST[e.status]));
        if (e.status === 'rejected') { const again = el('button', null, 'আবার আবেদন করুন'); again.onclick = () => openForm(c, b); row.append(again); }
        if (['approved', 'completed'].includes(e.status)) {
          const { data: L } = await sb.from('batch_links').select('*').eq('batch_id', b.id).maybeSingle();
          if (L?.zoom_url) { const a = el('a', 'btn fill', 'Zoom ক্লাসে যোগ দিন'); a.href = L.zoom_url; a.target = '_blank'; a.rel = 'noopener'; row.append(a); }
          if (L?.note) row.append(el('small', null, L.note));
        }
      } else if (left > 0) {
        const btn = el('button', null, 'ভর্তি হোন'); btn.onclick = () => openForm(c, b); row.append(btn);
      } else row.append(el('b', null, 'আসন পূর্ণ'));
      card.append(row);
    }
    if (!(batches || []).some(x => x.course_id === c.id)) {
      const a = el('a', 'btn fill', 'পরবর্তী ব্যাচ জানতে যোগাযোগ করুন'); a.href = 'appointment.html?service=' + encodeURIComponent(c.title);
      card.append(el('p', null, 'নতুন ব্যাচ শিগগিরই শুরু হবে ইনশাআল্লাহ।'), a);
    }
    list.append(card);
  }
})();

function payInfo() {
  const m = $('m').value, num = m === 'bKash' ? pay.pay_bkash : m === 'Nagad' ? pay.pay_nagad : '';
  $('payinfo').textContent = [m === 'সরাসরি নগদ' ? 'অফিসে টাকা দিয়ে রসিদ নম্বর লিখুন।' : num ? `${m} নম্বরে ৳${picked.c.fee_bdt} Send Money করুন: ${num}` : 'পেমেন্ট নম্বর জানতে আমাদের সাথে যোগাযোগ করুন।', pay.pay_note].filter(Boolean).join('\n');
}
function openForm(c, b) {
  if (!user) return location.href = 'login.html?next=courses.html';
  picked = { c, b }; $('dt').textContent = `${c.title} — ${b.name} (৳${c.fee_bdt})`; $('err').textContent = ''; payInfo(); $('dlg').showModal();
}
$('m').onchange = payInfo;
$('f').onsubmit = async ev => {
  ev.preventDefault(); const { c, b } = picked, btn = ev.submitter; btn.disabled = true;
  const fail = t => { $('err').textContent = t; btn.disabled = false; };
  const { error } = await sb.rpc('apply_course', { p_batch: b.id, p_method: $('m').value, p_trx: $('trx').value });
  if (error) {
    if (error.code !== 'PGRST202') return fail(error.message);
    // 07 SQL not run yet: save the application the old way
    const { data: en, error: ee } = await sb.from('enrollments').insert({ course_id: c.id, batch_id: b.id }).select().single();
    if (ee) return fail(ee.code === '23505' ? 'আপনি এই ব্যাচে আগেই আবেদন করেছেন।' : ee.message);
    const { error: pe } = await sb.from('payments').insert({ user_id: user.id, purpose: 'course', ref_id: en.id, amount_bdt: c.fee_bdt, method: $('m').value, trx_id: $('trx').value });
    if (pe) return fail(pe.message);
  }
  alert('আবেদন জমা হয়েছে ✓ পেমেন্ট যাচাই করে অনুমোদন দেওয়া হবে ইনশাআল্লাহ।');
  location.href = 'dashboard.html';
};

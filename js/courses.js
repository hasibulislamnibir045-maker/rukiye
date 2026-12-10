const $ = id => document.getElementById(id);
const ST = { pending: 'অনুমোদনের অপেক্ষায়', approved: 'ভর্তি অনুমোদিত ✓', rejected: 'বাতিল', completed: 'কোর্স সম্পন্ন' };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let user, picked;

(async () => {
  user = (await sb.auth.getUser()).data.user;
  const [{ data: courses }, { data: batches }] = await Promise.all([
    sb.from('courses').select('*').eq('is_published', true), sb.from('batches').select('*')]);
  const mine = user ? (await sb.from('enrollments').select('*').eq('user_id', user.id)).data || [] : [];
  const list = $('list');
  if (!courses?.length) list.append(el('p', null, 'এখনো কোনো কোর্স প্রকাশিত হয়নি।'));
  for (const c of courses || []) {
    const card = el('div', 'card');
    card.append(el('h3', null, c.title), el('p', 'pre', c.description || ''), el('p', null, `ফি: ৳${c.fee_bdt} · ${c.duration_days} দিনের কোর্স`));
    if (c.video_url) {
      const box = el('div', 'course-video' + (fbReel(c.video_url) ? ' reel' : ''));
      box.append(fbVideo(c.video_url) ? fbFrame(c.video_url) : embedNode(c.video_url));
      card.querySelector('h3').after(box);
    }
    for (const b of (batches || []).filter(x => x.course_id === c.id)) {
      const { data: left } = await sb.rpc('batch_open_seats', { b: b.id });
      const row = el('div', 'row');
      row.append(el('span', null, `${b.name} · শুরু: ${b.starts_on || '—'} · খালি আসন: ${left}`));
      const e = mine.find(m => m.batch_id === b.id);
      if (e) {
        row.append(el('b', null, ST[e.status]));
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
    list.append(card);
  }
})();

function openForm(c, b) {
  if (!user) return location.href = 'login.html?next=courses.html';
  picked = { c, b }; $('dt').textContent = `${c.title} — ${b.name} (৳${c.fee_bdt})`; $('err').textContent = ''; $('dlg').showModal();
}
$('f').onsubmit = async ev => {
  ev.preventDefault(); const { c, b } = picked;
  const { data: en, error } = await sb.from('enrollments').insert({ course_id: c.id, batch_id: b.id }).select().single();
  if (error) return $('err').textContent = error.code === '23505' ? 'আপনি এই ব্যাচে আগেই আবেদন করেছেন।' : error.message;
  const { error: pe } = await sb.from('payments').insert({ user_id: user.id, purpose: 'course', ref_id: en.id, amount_bdt: c.fee_bdt, method: $('m').value, trx_id: $('trx').value });
  if (pe) return $('err').textContent = pe.message;
  location.reload();
};

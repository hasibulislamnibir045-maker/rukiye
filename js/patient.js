(async () => {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return location.href = 'login.html?next=patient.html';
  // filter by user_id: staff accounts can read every row, this page shows only your own
  const { data, error } = await sb.from('appointments').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  const box = $('list'); box.innerHTML = '';
  if (error) return box.append(el('p', null, 'তথ্য আনা যায়নি।'));
  if (!data.length) return box.append(el('p', null, 'এখনো কোনো অ্যাপয়েন্টমেন্ট নেই।'));
  const st = { pending: 'অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'প্রত্যাখ্যাত', completed: 'সম্পন্ন', cancelled: 'বাতিল' };
  data.forEach(a => {
    const row = el('div', 'cls-row'), info = el('div');
    info.append(el('b', null, a.service_title || 'পরামর্শ'), el('small', 'block', [a.preferred_date, a.preferred_time].filter(Boolean).join(' · ')));
    if (a.admin_note) info.append(el('p', 'small pre', 'নির্দেশনা: ' + a.admin_note));
    row.append(info, el('span', 'badge', st[a.status] || a.status)); box.append(row);
  });
})();

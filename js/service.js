(async () => {
  const box = $('content'), id = new URLSearchParams(location.search).get('id');
  const { data } = id ? await sb.from('services').select('*').eq('id', id).eq('is_active', true) : { data: [] };
  box.innerHTML = '';
  const v = data?.[0];
  if (!v) return box.append(el('p', 'center', 'সেবাটি পাওয়া যায়নি।'));
  document.title = v.title;
  box.append(el('h1', null, v.title));
  if (isLink(v.image_url)) box.append(img(v.image_url, 'card-img'));
  box.append(el('p', 'pre', v.details || v.description || ''));
  const a = el('a', 'btn fill', 'অ্যাপয়েন্টমেন্ট নিন'); a.href = 'appointment.html?service=' + encodeURIComponent(v.title); box.append(a);
})();

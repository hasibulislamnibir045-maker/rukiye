const box = document.getElementById('items'), cats = document.getElementById('cats');
const audio = url => { const a = el('audio'); a.controls = true; a.preload = 'none'; a.src = url; return a; };
const note = t => { box.innerHTML = ''; box.append(el('p', 'center', t)); };
let current, all = [];
const subs = document.getElementById('subs');

async function show(cat, sub) {
  current = cat.slug + '/' + (sub?.slug || '');
  document.getElementById('q').value = '';
  [...cats.children].forEach(b => b.classList.toggle('on', b.dataset.slug === cat.slug));
  const kids = all.filter(c => c.parent_id === cat.id);
  const folders = cat.slug === 'ayat';
  subs.innerHTML = ''; subs.hidden = !kids.length || (folders && !sub);
  if (folders && sub) { const back = el('button', 'tab', '← সব সূরা'); back.onclick = () => show(cat); subs.append(back, el('b', null, '📁 ' + sub.name)); }
  if (kids.length && !folders) [null, ...kids].forEach(k => {
    const b = el('button', 'tab', k ? k.name : 'সব'); b.classList.toggle('on', (k?.id || null) === (sub?.id || null));
    b.onclick = () => show(cat, k); subs.append(b);
  });
  history.replaceState(null, '', '?cat=' + cat.slug + (sub ? '&sub=' + sub.slug : ''));
  note('লোড হচ্ছে...');
  const ids = sub ? [sub.id] : folders ? [cat.id] : [cat.id, ...kids.map(k => k.id)];
  const q = cat.slug === 'audio' ? sb.from('audio_library').select('*').eq('is_active', true).order('sort_order')
    : cat.slug === 'masail' ? sb.from('masail').select('*').eq('is_published', true).order('created_at', { ascending: false })
    : sb.from('knowledge_items').select('*').in('category_id', ids).eq('is_active', true).order('sort_order');
  const { data, error } = await q;
  const mine = cat.slug + '/' + (sub?.slug || '');
  if (current !== mine) return;
  if (error) return note('তথ্য আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  if (!data.length && !(folders && !sub && kids.length)) return note('এই বিভাগে শিগগিরই বিষয়বস্তু যোগ করা হবে ইনশাআল্লাহ।');
  box.innerHTML = '';
  if (folders && !sub) kids.forEach(k => {
    const c = el('article', 'card file'), b = el('button', 'tab', '📁 ' + k.name);
    b.style.width = '100%'; b.onclick = () => show(cat, k); c.append(b); box.append(c);
  });
  data.forEach(r => {
    const text = r.arabic || r.translation || r.description || r.answer || r.pronunciation;
    const c = el('article', text ? 'card' : 'card file');
    c.append(el('h3', null, r.title || r.question));
    const from = !sub && r.category_id !== cat.id && all.find(x => x.id === r.category_id);
    if (from) c.append(el('p', 'small', from.name));
    if (isLink(r.image_url)) c.append(img(r.image_url, 'card-img'));
    if (r.arabic) { const p = el('p', 'ar arabic', r.arabic); p.lang = 'ar'; p.dir = 'rtl'; c.append(p); }
    if (r.pronunciation) c.append(el('p', 'pre', 'উচ্চারণ: ' + r.pronunciation));
    if (r.translation) c.append(el('p', 'pre', 'অর্থ: ' + r.translation));
    if (r.description || r.answer) c.append(el('p', 'pre', r.description || r.answer));
    if (r.reciter) c.append(el('p', 'small', 'তিলাওয়াত: ' + r.reciter));
    if (r.reference) c.append(el('p', 'small', 'সূত্র: ' + r.reference));
    if (/^https:\/\//.test(r.audio_url || '')) c.append(audio(r.audio_url));
    if (isLink(r.pdf_url)) { const a = el('a', 'more', '📄 PDF খুলুন'); a.href = r.pdf_url; a.target = '_blank'; a.rel = 'noopener'; c.append(a); }
    box.append(c);
  });
}

document.getElementById('q').oninput = e => {
  const want = e.target.value.trim().toLowerCase();
  box.querySelectorAll('article').forEach(a => { a.hidden = !a.textContent.toLowerCase().includes(want); });
};

(async () => {
  const { data, error } = await sb.from('islamic_categories').select('*').eq('is_active', true).order('sort_order');
  if (error || !data?.length) return note('লাইব্রেরি এই মুহূর্তে পাওয়া যাচ্ছে না।');
  all = data;
  const ids = new Set(data.map(c => c.id));
  const tops = data.filter(c => !c.parent_id || !ids.has(c.parent_id));
  tops.forEach(cat => {
    const b = el('button', 'tab', cat.name); b.dataset.slug = cat.slug; b.onclick = () => show(cat); cats.append(b);
  });
  const p = new URLSearchParams(location.search);
  const cat = tops.find(c => c.slug === p.get('cat')) || tops[0];
  show(cat, all.find(c => c.parent_id === cat.id && c.slug === p.get('sub')));
})();

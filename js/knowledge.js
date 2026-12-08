const box = document.getElementById('items'), cats = document.getElementById('cats');
const audio = url => { const a = el('audio'); a.controls = true; a.preload = 'none'; a.src = url; return a; };
const note = t => { box.innerHTML = ''; box.append(el('p', 'center', t)); };
let current;

async function show(cat) {
  current = cat.slug;
  document.getElementById('q').value = '';
  [...cats.children].forEach(b => b.classList.toggle('on', b.dataset.slug === cat.slug));
  history.replaceState(null, '', '?cat=' + cat.slug);
  note('লোড হচ্ছে...');
  const q = cat.slug === 'audio' ? sb.from('audio_library').select('*').eq('is_active', true).order('sort_order')
    : cat.slug === 'masail' ? sb.from('masail').select('*').eq('is_published', true).order('created_at', { ascending: false })
    : sb.from('knowledge_items').select('*').eq('category_id', cat.id).eq('is_active', true).order('sort_order');
  const { data, error } = await q;
  if (current !== cat.slug) return;
  if (error) return note('তথ্য আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  if (!data.length) return note('এই বিভাগে শিগগিরই বিষয়বস্তু যোগ করা হবে ইনশাআল্লাহ।');
  box.innerHTML = '';
  data.forEach(r => {
    const c = el('article', 'card');
    c.append(el('h3', null, r.title || r.question));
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
  data.forEach(cat => {
    const b = el('button', 'tab', cat.name); b.dataset.slug = cat.slug; b.onclick = () => show(cat); cats.append(b);
  });
  const want = new URLSearchParams(location.search).get('cat');
  show(data.find(c => c.slug === want) || data[0]);
})();

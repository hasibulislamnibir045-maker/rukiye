// Library screens: ?cat= opens a category, &sub= opens a folder, neither shows the icon grid.
const $lb = id => document.getElementById(id);
const box = $lb('items'), grid = $lb('tiles'), hero = $lb('hero');
const audio = url => { const a = el('audio'); a.controls = true; a.preload = 'none'; a.src = url; return a; };
const note = t => { box.innerHTML = ''; box.append(el('p', 'center', t)); };
const HEROES = {
  home: ['وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ', 'আর আমি নাযিল করেছি এমন কুরআন, যা মুমিনের জন্য আরোগ্য ও রহমতস্বরূপ', 'সূরাঃ আল-ইসরা (১৭ঃ৮২)'],
  ayat: ['', 'অতঃপর তারা (ফেরাউনের হায়ার করা জাদুকররা) যখন (লাঠি ও রশি) নিক্ষেপ করল তখন মূসা বলল, ‘তোমরা যা এনেছো তা জাদু, নিশ্চয়ই আল্লাহ্ একে অসার করে দিবেন। আল্লাহ্ অবশ্যই অশান্তি সৃষ্টিকারীদের কর্ম সার্থক করেন না।’', 'সূরাঃ ইউনুস (১০ঃ৮১)']
};

function showHero(key) {
  const h = HEROES[key]; hero.hidden = !h; if (!h) return;
  const [ar, bn, ref] = h;
  if (ar) { const p = el('p', 'arabic', ar); p.lang = 'ar'; p.dir = 'rtl'; hero.append(p); }
  hero.append(el('p', null, bn), el('p', null, ref));
}
function tile(href, icon, name, small) {
  const a = el('a', 'lb-tile'); a.href = href; a.append(libIcon(icon), el('span', null, name));
  if (small) a.append(el('small', null, small));
  return a;
}
function itemCard(r, from) {
  const c = el('article', 'card');
  c.append(el('h3', null, r.title || r.question));
  if (from) c.append(el('p', 'small', from));
  if (isLink(r.image_url)) c.append(img(r.image_url, 'card-img'));
  if (r.arabic) { const p = el('p', 'ar arabic', r.arabic); p.lang = 'ar'; p.dir = 'rtl'; c.append(p); }
  if (r.pronunciation) c.append(el('p', 'pre', 'উচ্চারণ: ' + r.pronunciation));
  if (r.translation) c.append(el('p', 'pre', 'অর্থ: ' + r.translation));
  if (r.description || r.answer) c.append(el('p', 'pre', r.description || r.answer));
  if (r.reciter) c.append(el('p', 'small', 'তিলাওয়াত: ' + r.reciter));
  if (r.reference) c.append(el('p', 'small', 'সূত্র: ' + r.reference));
  if (isLink(r.audio_url)) c.append(audio(r.audio_url));
  if (isLink(r.pdf_url)) { const a = el('a', 'more', '📄 PDF খুলুন'); a.href = r.pdf_url; a.target = '_blank'; a.rel = 'noopener'; c.append(a); }
  return c;
}

$lb('q').oninput = e => {
  const want = e.target.value.trim().toLowerCase();
  [...grid.children, ...box.querySelectorAll('article')].forEach(a => { a.style.display = a.textContent.toLowerCase().includes(want) ? '' : 'none'; });
};
const dark = on => document.body.classList.toggle('dark', on);
try { dark(localStorage.getItem('lib-dark') === '1'); } catch {}
$lb('moon').onclick = () => { const on = !document.body.classList.contains('dark'); dark(on); try { localStorage.setItem('lib-dark', on ? '1' : '0'); } catch {} };

(async () => {
  const { data: all, error } = await sb.from('islamic_categories').select('*').eq('is_active', true).order('sort_order');
  if (error || !all?.length) return note('লাইব্রেরি এই মুহূর্তে পাওয়া যাচ্ছে না।');
  const ids = new Set(all.map(c => c.id));
  const tops = all.filter(c => !c.parent_id || !ids.has(c.parent_id));
  const p = new URLSearchParams(location.search);
  const cat = tops.find(c => c.slug === p.get('cat'));
  if (!cat) {
    showHero('home'); box.innerHTML = ''; $lb('q').hidden = true;
    return grid.append(...tops.map(c => tile('?cat=' + c.slug, c.slug, c.name)));
  }
  const kids = all.filter(c => c.parent_id === cat.id);
  const sub = kids.find(c => c.slug === p.get('sub'));
  const open = sub || cat;
  $lb('title').textContent = open.name; document.title = open.name + ' — ইসলামিক লাইব্রেরি';
  $lb('back').href = sub ? '?cat=' + cat.slug : 'knowledge.html';
  if (!sub) showHero(cat.slug);

  // folders inside the category show as big boxes
  if (!sub) grid.append(...kids.map(k => tile(`?cat=${cat.slug}&sub=${k.slug}`, 'folder', k.name)));
  const q = cat.slug === 'audio' ? sb.from('audio_library').select('*').eq('is_active', true).order('sort_order')
    : cat.slug === 'masail' ? sb.from('masail').select('*').eq('is_published', true).order('created_at', { ascending: false })
    : sb.from('knowledge_items').select('*').eq('category_id', open.id).eq('is_active', true).order('sort_order');
  const { data, error: fail } = await q;
  if (fail) return note('তথ্য আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  box.innerHTML = '';
  if (!data.length && !grid.children.length) return note('এই বিভাগে শিগগিরই বিষয়বস্তু যোগ করা হবে ইনশাআল্লাহ।');
  box.append(...data.map(r => itemCard(r)));
})();

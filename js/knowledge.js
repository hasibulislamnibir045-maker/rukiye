// Library screens: no query = icon grid, ?cat= list, &sub= folder, &item= reading page.
const $lb = id => document.getElementById(id);
const box = $lb('items'), grid = $lb('tiles'), hero = $lb('hero'), search = $lb('q');
const bnum = n => Number(n).toLocaleString('bn-BD');
const HEROES = {
  home: ['وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ', 'আর আমি নাযিল করেছি এমন কুরআন, যা মুমিনের জন্য আরোগ্য ও রহমতস্বরূপ', 'সূরা আল-ইসরা (১৭ঃ৮২)'],
  ayat: ['', 'অতঃপর তারা (ফেরাউনের হায়ার করা জাদুকররা) যখন (লাঠি ও রশি) নিক্ষেপ করল তখন মূসা বলল, ‘তোমরা যা এনেছো তা জাদু, নিশ্চয়ই আল্লাহ্ একে অসার করে দিবেন। আল্লাহ্ অবশ্যই অশান্তি সৃষ্টিকারীদের কর্ম সার্থক করেন না।’', 'সূরা ইউনুস (১০ঃ৮১)']
};

function showHero(key) {
  const h = HEROES[key]; hero.hidden = !h; if (!h) return;
  const [ar, bn, ref] = h;
  if (ar) { const p = el('p', 'arabic', ar); p.lang = 'ar'; p.dir = 'rtl'; hero.append(p); }
  hero.append(el('p', null, bn), el('p', null, ref));
}
function empty(text) {
  const d = el('div', 'lb-empty'); d.append(el('b', null, '۞'), el('p', null, text));
  box.replaceChildren(d);
}
function row(href, no, name, small) {
  const a = el('a', 'lb-row'), t = el('span', null, name); a.href = href;
  if (small) t.append(el('small', null, small));
  a.append(el('span', 'lb-num', bnum(no)), t);
  return a;
}
const audioNode = url => { const a = el('audio'); a.controls = true; a.preload = 'none'; a.src = url; return a; };
// "## " at the start of a line makes a sub-heading inside an article
function article(text) {
  return text.split(/^##\s+/m).flatMap((part, i) => {
    if (!i) return part.trim() ? [el('p', 'pre', part.trim())] : [];
    const [head, ...rest] = part.split('\n'), body = rest.join('\n').trim();
    return [el('h3', null, head.trim()), ...(body ? [el('p', 'pre', body)] : [])];
  });
}
function content(r) {
  const out = [];
  const block = (label, text) => { const d = el('div', 'lb-block'); d.append(el('b', null, label), el('p', 'pre', text)); return d; };
  if (isLink(r.image_url)) out.push(img(r.image_url));
  if (r.arabic) { const p = el('p', 'arabic', r.arabic); p.lang = 'ar'; p.dir = 'rtl'; out.push(p); }
  if (r.pronunciation) out.push(block('উচ্চারণ', r.pronunciation));
  if (r.translation) out.push(block('অর্থ', r.translation));
  if (r.description || r.answer) out.push(...article(r.description || r.answer));
  if (r.reciter) out.push(el('p', null, 'তিলাওয়াত: ' + r.reciter));
  if (r.reference) out.push(el('p', 'lb-ref', 'সূত্র: ' + r.reference));
  if (isLink(r.audio_url)) out.push(audioNode(r.audio_url));
  if (isLink(r.pdf_url)) { const a = el('a', null, '📄 PDF খুলুন'); a.href = r.pdf_url; a.target = '_blank'; a.rel = 'noopener'; out.push(a); }
  return out;
}
// a surah folder reads as one continuous page, ayah by ayah
function surah(list) {
  const tools = el('div', 'lb-tools'), btn = (t, n) => { const b = el('button', null, t); b.type = 'button'; b.onclick = () => setSize(size + n); return b; };
  tools.append(btn('অ−', -.1), btn('অ+', .1));
  box.replaceChildren(tools, ...list.map(r => {
    const a = el('article', 'lb-read'); a.append(el('span', 'lb-num', bnum(r.sort_order || list.indexOf(r) + 1)), ...content({ ...r, reference: null })); return a;
  }));
}
// audio and questions open in place
function accordion(r, no, icon) {
  const d = el('details', 'lb-acc'), s = el('summary'), body = el('div', 'lb-body');
  s.append(el('span', 'lb-num', bnum(no)), el('span', null, (icon || '') + (r.title || r.question)));
  body.append(...content(r)); d.append(s, body);
  d.ontoggle = () => { if (d.open) box.querySelectorAll('details[open]').forEach(x => { if (x !== d) x.open = false; }); else d.querySelector('audio')?.pause(); };
  return d;
}

let size = 1.05;
const setSize = n => { size = Math.min(1.7, Math.max(.9, n)); document.body.style.setProperty('--lb-size', size + 'rem'); try { localStorage.setItem('lib-size', size); } catch {} };
function read(list, i, base) {
  const r = list[i], page = el('article', 'lb-read'), tools = el('div', 'lb-tools'), nav = el('div', 'lb-pn');
  const btn = (text, fn) => { const b = el('button', null, text); b.type = 'button'; b.onclick = fn; return b; };
  page.append(el('h2', null, r.title), ...content(r));
  const copy = btn('কপি', async () => {
    try { await navigator.clipboard.writeText([r.title, r.arabic, r.pronunciation, r.translation, r.description, r.reference].filter(Boolean).join('\n\n')); copy.textContent = 'কপি হয়েছে ✓'; }
    catch { copy.textContent = 'কপি হয়নি'; }
  });
  tools.append(btn('অ−', () => setSize(size - .1)), btn('অ+', () => setSize(size + .1)), copy);
  const go = (k, text) => { const a = el('a', null, text); a.href = base + '&item=' + list[k].id; return a; };
  if (i > 0) nav.append(go(i - 1, '‹ আগেরটি'));
  if (i < list.length - 1) nav.append(go(i + 1, 'পরেরটি ›'));
  box.replaceChildren(tools, page, nav);
}

search.oninput = () => {
  const want = search.value.trim().toLowerCase();
  [...box.children].forEach(x => { x.style.display = x.textContent.toLowerCase().includes(want) ? '' : 'none'; });
};
const dark = on => document.body.classList.toggle('dark', on);
try { dark(localStorage.getItem('lib-dark') === '1'); setSize(+localStorage.getItem('lib-size') || size); } catch {}
$lb('moon').onclick = () => { const on = !document.body.classList.contains('dark'); dark(on); try { localStorage.setItem('lib-dark', on ? '1' : '0'); } catch {} };

(async () => {
  const { data: all, error } = await sb.from('islamic_categories').select('*').eq('is_active', true).order('sort_order');
  if (error || !all?.length) return empty('লাইব্রেরি এই মুহূর্তে পাওয়া যাচ্ছে না।');
  const ids = new Set(all.map(c => c.id));
  const tops = all.filter(c => !c.parent_id || !ids.has(c.parent_id));
  const p = new URLSearchParams(location.search);
  const cat = tops.find(c => c.slug === p.get('cat'));

  if (!cat) {
    showHero('home'); search.hidden = true; box.replaceChildren();
    return grid.append(...tops.map(c => { const a = el('a', 'lb-tile'); a.href = '?cat=' + c.slug; a.append(libIcon(c.slug), el('span', null, c.name)); return a; }));
  }
  const kids = all.filter(c => c.parent_id === cat.id);
  const sub = kids.find(c => c.slug === p.get('sub'));
  const open = sub || cat, base = `?cat=${cat.slug}` + (sub ? '&sub=' + sub.slug : '');
  $lb('title').textContent = open.name; document.title = open.name + ' — ইসলামিক লাইব্রেরি';
  $lb('back').href = sub ? '?cat=' + cat.slug : 'knowledge.html';

  const q = cat.slug === 'audio' ? sb.from('audio_library').select('*').eq('is_active', true).order('sort_order')
    : cat.slug === 'masail' ? sb.from('masail').select('*').eq('is_published', true).order('created_at', { ascending: false })
    : sb.from('knowledge_items').select('*').eq('category_id', open.id).eq('is_active', true).order('sort_order');
  const { data, error: fail } = await q;
  if (fail) return empty('তথ্য আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');

  const at = data.findIndex(r => r.id === p.get('item'));
  if (at >= 0) {
    search.hidden = true; $lb('back').href = base; $lb('title').textContent = data[at].title;
    return read(data, at, base);
  }
  if (!sub) showHero(cat.slug);
  const folders = sub ? [] : kids;
  if (!data.length && !folders.length) { search.hidden = true; return empty('এই বিভাগে শিগগিরই বিষয়বস্তু যোগ করা হবে ইনশাআল্লাহ।'); }
  if (sub?.slug.startsWith('surah-') && data.length) { search.hidden = false; return surah(data); }
  const n = folders.length;
  box.replaceChildren(
    ...folders.map((k, i) => row(`?cat=${cat.slug}&sub=${k.slug}`, k.slug.startsWith('surah-') ? k.sort_order : i + 1, k.name)),
    ...data.map((r, i) => cat.slug === 'audio' || cat.slug === 'masail' ? accordion(r, n + i + 1, cat.slug === 'audio' ? '🔊 ' : '')
      : row(`${base}&item=${r.id}`, n + i + 1, r.title, r.reference)));
})();

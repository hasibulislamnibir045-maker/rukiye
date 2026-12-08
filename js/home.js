
(async () => {
  /* ---- settings ---- */
  const { data: ss } = await sb.from('site_settings').select('key,value');
  const s = Object.fromEntries((ss || []).map(r => [r.key, r.value || '']));
  document.querySelectorAll('[data-text]').forEach(x => { if (s[x.dataset.text]) x.textContent = s[x.dataset.text]; });
  document.querySelectorAll('[data-img]').forEach(x => { if (s[x.dataset.img]) { x.src = s[x.dataset.img]; x.hidden = false; } });
  document.querySelectorAll('[data-show-if]').forEach(x => { x.hidden = !x.dataset.showIf.split(',').some(k => s[k]); });
  if (s.site_name) document.title = s.site_name + ' — রুকইয়াহ শরইয়াহ হেলিং সেন্টার';

  // hero bg image (optional key hero_image)
  if (s.hero_image) { const b = document.querySelector('.hero-bg-img'); b.src = s.hero_image; b.hidden = false; }

  [['color_primary', '--emerald'], ['color_gold', '--gold']].forEach(([k, v]) => { if (/^#[0-9a-f]{6}$/i.test(s[k] || '')) document.documentElement.style.setProperty(v, s[k]); });

  // announcement
  if (s.announcement_text) { $('annc-text').textContent = s.announcement_text; $('annc').hidden = false; }

  // contact
  if (s.phone) $('c-phone').textContent = '📞 ' + s.phone;
  if (s.address) $('c-addr').textContent = s.address;
  if (s.whatsapp) document.querySelectorAll('.js-wa').forEach(a => { a.href = 'https://wa.me/' + encodeURIComponent(s.whatsapp); });
  if (s.map_url) { const a = $('c-map'); a.href = s.map_url; a.hidden = false; }
  $('yr').textContent = new Date().getFullYear();

  /* ---- services ---- */
  const { data: services } = await sb.from('services').select('*').eq('is_active', true);
  if (services?.length) {
    services.forEach(v => {
      const c = el('div', 'card');
      if (v.image_url) c.append(img(v.image_url, 'card-img'));
      const a = el('a', 'more', 'বিস্তারিত দেখুন →'); a.href = 'service.html?id=' + encodeURIComponent(v.id);
      c.append(el('h3', null, v.title), el('p', null, v.description || ''), a);
      $('svc-grid').append(c);
    });
    $('services').hidden = false;
  }

  /* ---- testimonials (two systems) ---- */
  const { data: tst } = await sb.from('testimonials').select('*').eq('is_approved', true).eq('is_active', true).order('sort_order');
  if (tst?.length) {
    const build = (kind, box) => {
      const rows = tst.filter(t => t.kind === kind);
      if (!rows.length) return false;
      const track = el('div', 't-track');
      rows.forEach(t => {
        const card = el('div', 't-card');
        const stars = el('div', 'stars', '★'.repeat(t.rating || 5) + '☆'.repeat(5 - (t.rating || 5)));
        card.append(stars, el('p', null, '“' + (t.content || '') + '”'));
        const who = el('div', 't-who');
        if (t.photo_url) { const i = document.createElement('img'); i.src = t.photo_url; i.alt = ''; who.append(i); }
        else { const i = el('span', 'play', (t.name || '؟').slice(0, 1)); i.style.width = '44px'; i.style.height = '44px'; i.style.borderRadius = '50%'; i.style.fontSize = '.9rem'; who.append(i); }
        const nm = el('div'); nm.append(el('b', null, t.name || ''), el('small', null, (t.designation || '') + (t.review_date ? ' · ' + t.review_date : '')));
        if (t.course_name) nm.append(el('small', 'course', t.course_name));
        who.append(nm); card.append(who);
        if (t.video_url) { const v = el('button', 'btn-s t-video', '▶ ভিডিও রিভিউ'); v.onclick = () => openVideoModal(t.video_url); card.append(v); }
        track.append(card);
      });
      box.append(track);
      return true;
    };
    const hasP = build('patient', $('t-patient'));
    const hasS = build('student', $('t-student'));
    if (hasP || hasS) {
      $('testimonials').hidden = false;
      if (!hasP) { $('tab-patient').hidden = true; $('t-patient').hidden = true; $('tab-student').classList.add('on'); $('t-student').hidden = false; }
      if (!hasS) $('tab-student').hidden = true;
    }
  }
  $('tab-patient').onclick = () => { $('tab-patient').classList.add('on'); $('tab-student').classList.remove('on'); $('t-patient').hidden = false; $('t-student').hidden = true; };
  $('tab-student').onclick = () => { $('tab-student').classList.add('on'); $('tab-patient').classList.remove('on'); $('t-student').hidden = false; $('t-patient').hidden = true; };

  /* ---- review video strip ---- */
  const { data: rvs } = await sb.from('review_videos').select('*').eq('kind', 'strip').eq('is_active', true).order('sort_order');
  if (rvs?.length) {
    if (s.review_strip_title) $('rv-title').textContent = s.review_strip_title;
    const track = el('div', 'v-track');
    // few videos: no loop, no duplicates
    const loop = rvs.length > 3;
    if (!loop) track.classList.add('still');
    rvs.forEach(v => track.append(videoCard(v)));
    if (loop) rvs.forEach(v => { const c = videoCard(v); c.classList.add('dup'); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); track.append(c); });
    $('rv-strip').append(track);
    $('sec-rv').hidden = false;
  }

  /* ---- courses preview ---- */
  const { data: courses } = await sb.from('courses').select('*,batches(name,starts_on)').eq('is_published', true).limit(6);
  if (courses?.length) {
    for (const c of courses.slice(0, 3)) {
      const card = el('div', 'card');
      card.append(el('h3', null, c.title), el('p', 'small pre', c.description || ''));
      const b = (c.batches || [])[0];
      card.append(el('p', null, `⏱ ${c.duration_days || '—'} দিন · 💰 ফি ৳${c.fee_bdt}` + (b ? ` · 🎓 ${b.name}` : '')));
      const a = el('a', 'btn fill', 'ভর্তি হোন'); a.href = 'courses.html';
      card.append(a); $('course-grid').append(card);
    }
    $('sec-courses').hidden = false;
  }

  /* ---- upcoming classes (public list; zoom only for enrolled via RLS) ---- */
  const { data: user } = await sb.auth.getUser();
  const { data: sessions } = await sb.from('class_sessions').select('*,batches(name,courses(title))').gte('starts_at', new Date().toISOString()).neq('status', 'cancelled').order('starts_at').limit(6);
  if (sessions?.length) {
    sessions.forEach(cl => {
      const row = el('div', 'cls-row');
      const info = el('div');
      info.append(el('b', null, cl.title || 'ক্লাস'));
      const bn = cl.batches ? `${cl.batches.name} · ${cl.batches.courses?.title || ''}` : '';
      info.append(el('small', null, `${bn ? bn + ' · ' : ''}${new Date(cl.starts_at).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })}`));
      row.append(info);
      const badge = el('span', 'badge', cl.status === 'live' ? '🔴 লাইভ' : 'নির্ধারিত');
      if (cl.status === 'live') badge.classList.add('live');
      row.append(badge);
      if (cl.zoom_url) { const a = el('a', 'btn-s', 'Zoom এ যোগ দিন'); a.href = cl.zoom_url; a.target = '_blank'; a.rel = 'noopener'; row.append(a); }
      else row.append(el('span', 'small', '🔒 ভর্তি হলে লিংক দেখা যাবে'));
      $('cls-list').append(row);
    });
    $('sec-classes').hidden = false;
  }

  /* ---- blog preview ---- */
  const { data: posts } = await sb.from('blogs').select('slug,title,excerpt,cover_url,published_at,reading_minutes').eq('is_published', true).order('published_at', { ascending: false }).limit(20);
  const blogs = (posts || []).filter(b => !b.published_at || new Date(b.published_at) <= new Date()).slice(0, 3);
  if (blogs?.length) {
    blogs.forEach(b => {
      const card = el('div', 'card');
      if (b.cover_url) card.append(img(b.cover_url, 'card-img'));
      const h3 = el('h3'), a = el('a', 'plain', b.title); a.href = 'blog.html?slug=' + encodeURIComponent(b.slug); h3.append(a);
      card.append(h3, el('p', 'small', b.excerpt || ''), el('p', 'small', (b.published_at ? new Date(b.published_at).toLocaleDateString('bn-BD') + ' · ' : '') + (b.reading_minutes || 5) + ' মিনিট পড়া'));
      $('blog-grid').append(card);
    });
    $('blog').hidden = false;
  }

  /* ---- campaign video ---- */
  if (s.campaign_video_url) {
    if (s.campaign_video_title) $('cv-title').textContent = s.campaign_video_title;
    if (s.campaign_video_desc) $('cv-desc').textContent = s.campaign_video_desc;
    const box = $('cv-box');
    const inner = el('div', 'cv-inner');
    const play = el('div', 'cv-play'); play.append(el('span', 'play', '▶'));
    const src = videoThumb(s.campaign_video_url);
    if (src) { const i = document.createElement('img'); i.src = src; i.alt = ''; play.append(i); }
    play.onclick = () => { inner.innerHTML = ''; inner.append(embedNode(s.campaign_video_url, true)); };
    play.tabIndex = 0; play.setAttribute('role', 'button'); play.setAttribute('aria-label', 'ভিডিও চালান');
    play.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play.click(); } };
    inner.append(play); box.append(inner);
    $('sec-cv').hidden = false;
  }

  /* ---- student review videos ---- */
  const { data: stv } = await sb.from('review_videos').select('*').eq('kind', 'student').eq('is_active', true).order('sort_order');
  if (stv?.length) { stv.forEach(v => $('stv-grid').append(videoCard(v))); $('sec-stv').hidden = false; }

  /* ---- extra sections, theme, order ---- */
  await extras(s);

  /* ---- reveal on scroll ---- */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(x => io.observe(x));
})();

/* ---- mobile nav ---- */
const burger = $('burger'), links = $('nav-links');
burger.onclick = () => { const o = links.classList.toggle('open'); burger.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
links.addEventListener('click', e => { if (e.target.tagName === 'A') { links.classList.remove('open'); burger.classList.remove('open'); } });

async function extras(s) {
  const list = async q => (await q).data || [];

  /* 25-day course: text comes from site settings */
  if (s.course25_intro || s.course25_topics) {
    (s.course25_topics || '').split('\n').map(x => x.trim()).filter(Boolean).forEach(x => $('c25-topics').append(el('li', null, x)));
    [['মেয়াদ', '২৫ দিন'], ['ক্লাসের সময়', s.course25_time], ['কোর্স ফি', s.course25_fee], ['সার্টিফিকেট', s.course25_certificate]]
      .forEach(([k, v]) => { if (v) { const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); $('c25-facts').append(d); } });
    $('sec-c25').hidden = false;
  }

  if (isLink(s.app_url)) { $('app-btn').href = s.app_url; $('app-btn').hidden = false; $('app-soon').hidden = true; }
  [['f-fb', s.facebook_url], ['f-yt', s.youtube_url]].forEach(([id, u]) => { if (isLink(u)) { $(id).href = u; $(id).hidden = false; } });
  if (!s.intro_text) $('cta-about').href = '#knowledge';

  const kinds = { batch: 'নতুন ব্যাচ', zoom: 'Zoom ক্লাস', seminar: 'সেমিনার', course: 'বিশেষ কোর্স', announcement: 'ঘোষণা' };
  const now = Date.now() - 864e5;
  const events = (await list(sb.from('events').select('*').eq('is_active', true).order('starts_at')))
    .filter(e => !e.starts_at || new Date(e.starts_at) >= now).slice(0, 6);
  events.forEach(e => {
    const row = el('div', 'cls-row'), info = el('div');
    info.append(el('b', null, e.title));
    if (e.starts_at) info.append(el('small', 'block', new Date(e.starts_at).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })));
    if (e.details) info.append(el('p', 'small pre', e.details));
    row.append(info, el('span', 'badge', kinds[e.kind] || 'ঘোষণা'));
    if (isLink(e.link_url)) { const a = el('a', 'btn-s', 'বিস্তারিত'); a.href = e.link_url; a.target = '_blank'; a.rel = 'noopener'; row.append(a); }
    $('ev-list').append(row);
  });
  if (events.length) $('sec-events').hidden = false;

  const faqs = await list(sb.from('faqs').select('*').eq('is_active', true).order('sort_order'));
  faqs.forEach(f => { const d = el('details', 'faq'); d.append(el('summary', null, f.question), el('p', 'pre', f.answer)); $('faq-list').append(d); });
  if (faqs.length) $('sec-faq').hidden = false;

  /* section order + show/hide (only after 04 SQL, which adds the 'library' row) */
  const secs = await list(sb.from('homepage_sections').select('*').order('sort_order'));
  if (secs.some(x => x.section_key === 'library')) {
    // HTML order is the default (10, 20, 30...); a saved row overrides it
    [...document.querySelectorAll('[data-sec]')].map((node, i) => {
      const row = secs.find(x => x.section_key === node.dataset.sec);
      if (row) node.classList.toggle('off', !row.is_enabled);
      return { node, at: row ? row.sort_order : (i + 1) * 10 };
    }).sort((a, b) => a.at - b.at).forEach(x => $('main').append(x.node));
  }

  /* hero slider */
  const slides = await list(sb.from('hero_slides').select('*').eq('is_active', true).order('sort_order'));
  if (slides.length) heroSlider(slides);
}

function heroSlider(slides) {
  const title = document.querySelector('.hero h1'), sub = document.querySelector('.hero-sub'), ayah = document.querySelector('.bismillah');
  const arch = document.querySelector('.hero .arch img'), first = { t: title.textContent, s: sub.textContent, a: ayah.textContent, i: arch.getAttribute('src') };
  let n = 0, timer;
  const show = i => {
    n = i; const x = slides[i];
    title.textContent = x.title || first.t; sub.textContent = x.subtitle || first.s; ayah.textContent = x.ayah_arabic || first.a;
    $('ayah-tr').textContent = x.ayah_translation || ''; $('ayah-tr').hidden = !x.ayah_translation;
    const src = x.image_url || first.i;
    if (src) { arch.src = src; arch.hidden = false; } else { arch.removeAttribute('src'); arch.hidden = true; }
    [...$('dots').children].forEach((d, k) => d.classList.toggle('on', k === i));
  };
  const play = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show((n + 1) % slides.length), 7000); };
  if (slides.length > 1) {
    slides.forEach((_, i) => { const d = el('button'); d.setAttribute('aria-label', 'স্লাইড ' + (i + 1)); d.onclick = () => { show(i); play(); }; $('dots').append(d); });
    play();
  }
  show(0);
}

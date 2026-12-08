const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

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

  // announcement
  if (s.announcement_text) { $('annc-text').textContent = s.announcement_text; $('annc').hidden = false; }

  // contact
  if (s.phone) $('c-phone').textContent = '📞 ' + s.phone;
  if (s.address) $('c-addr').textContent = s.address;
  if (s.whatsapp) document.querySelectorAll('.js-wa').forEach(a => { a.href = 'https://wa.me/' + encodeURIComponent(s.whatsapp); });
  if (s.map_url) { const a = $('c-map'); a.href = s.map_url; a.hidden = false; }
  $('yr').textContent = new Date().getFullYear();

  /* ---- services ---- */
  const { data: services } = await sb.from('services').select('id,title,description').eq('is_active', true);
  if (services?.length) {
    services.forEach(v => {
      const c = el('div', 'card');
      c.append(el('h3', null, v.title), el('p', null, v.description || ''));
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
      [...rows, ...rows].forEach(t => {
        const card = el('div', 't-card');
        const stars = el('div', 'stars', '★'.repeat(t.rating || 5) + '☆'.repeat(5 - (t.rating || 5)));
        card.append(stars, el('p', null, '“' + (t.content || '') + '”'));
        const who = el('div', 't-who');
        if (t.photo_url) { const i = document.createElement('img'); i.src = t.photo_url; i.alt = ''; who.append(i); }
        else { const i = el('span', 'play', (t.name || '؟').slice(0, 1)); i.style.width = '44px'; i.style.height = '44px'; i.style.borderRadius = '50%'; i.style.fontSize = '.9rem'; who.append(i); }
        const nm = el('div'); nm.append(el('b', null, t.name || ''), el('small', null, (t.designation || '') + (t.review_date ? ' · ' + t.review_date : '')));
        who.append(nm); card.append(who); track.append(card);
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
  const { data: blogs } = await sb.from('blogs').select('slug,title,excerpt,cover_url,published_at,reading_minutes').eq('is_published', true).order('published_at', { ascending: false }).limit(3);
  if (blogs?.length) {
    blogs.forEach(b => {
      const card = el('div', 'card');
      card.append(el('h3', null, b.title), el('p', 'small', b.excerpt || ''), el('p', 'small', (b.published_at ? new Date(b.published_at).toLocaleDateString('bn-BD') + ' · ' : '') + (b.reading_minutes || 5) + ' মিনিট পড়া'));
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

  /* ---- reveal on scroll ---- */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .1 });
  document.querySelectorAll('.rv').forEach(x => io.observe(x));
})();

/* ---- mobile nav ---- */
const burger = $('burger'), links = $('nav-links');
burger.onclick = () => { const o = links.classList.toggle('open'); burger.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
links.addEventListener('click', e => { if (e.target.tagName === 'A') { links.classList.remove('open'); burger.classList.remove('open'); } });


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
      $('box-patient').hidden = !hasP; $('box-student').hidden = !hasS;
    }
  }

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
  const { data: courses } = await sb.from('courses').select('*,batches(name,starts_on)').eq('is_published', true);
  if (courses?.length) {
    for (const c of [mainCourse(courses)]) {
      const card = el('div', 'card course');
      let top = el('div', 'thumb', (c.duration_days || 25).toLocaleString('bn-BD') + ' দিন');
      if (c.video_url) {
        top = el('div', 'thumb vid-thumb');
        if (fbVideo(c.video_url)) top.append(fbFrame(c.video_url));
        else { const b = el('button', 'play', '▶'); b.setAttribute('aria-label', 'কোর্সের ভিডিও চালান'); b.onclick = () => openVideoModal(c.video_url, c.title); top.append(b); }
      }
      card.append(top, el('h3', null, c.title), el('p', 'small pre', c.description || ''));
      const b = (c.batches || [])[0];
      card.append(el('p', null, `⏱ ${c.duration_days || '—'} দিন · 💰 ফি ৳${c.fee_bdt}` + (b ? ` · 🎓 ${b.name}` : '')));
      const a = el('a', 'btn fill', 'ভর্তি হোন'); a.href = 'courses.html';
      card.append(a); $('course-grid').append(card);
    }
    $('sec-courses').hidden = false;
  }

  /* ---- upcoming classes (public list; zoom only for enrolled via RLS) ---- */
  const { data: user } = await sb.auth.getUser();
  const sessions = (await schedule()).filter(c => new Date(c.starts_at) >= Date.now() - 36e5).slice(0, 6);
  if (sessions.length) {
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
    if (fbVideo(s.campaign_video_url)) { box.append(inner); inner.append(fbFrame(s.campaign_video_url)); $('sec-cv').hidden = false; }
    else {
    const play = el('div', 'cv-play'); play.append(el('span', 'play', '▶'));
    const src = videoThumb(s.campaign_video_url);
    if (src) { const i = document.createElement('img'); i.src = src; i.alt = ''; play.append(i); }
    play.onclick = () => { inner.innerHTML = ''; inner.append(embedNode(s.campaign_video_url, true)); };
    play.tabIndex = 0; play.setAttribute('role', 'button'); play.setAttribute('aria-label', 'ভিডিও চালান');
    play.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play.click(); } };
    inner.append(play); box.append(inner);
    $('sec-cv').hidden = false;
    }
  }

  /* ---- student review videos ---- */
  const { data: stv } = await sb.from('review_videos').select('*').eq('kind', 'student').eq('is_active', true).order('sort_order');
  if (stv?.length) { stv.forEach(v => $('stv-grid').append(videoTile(v))); $('sec-stv').hidden = false; }

  /* ---- patient review videos ---- */
  const { data: ptv } = await sb.from('review_videos').select('*').eq('kind', 'patient').eq('is_active', true).order('sort_order');
  if (ptv?.length) { ptv.forEach(v => $('ptv-grid').append(videoTile(v))); $('sec-ptv').hidden = false; }

  /* ---- numbers under the hero: real counts only ---- */
  const count = async (t, col, val) => (await sb.from(t).select('id', { count: 'exact', head: true }).eq(col, val)).count || 0;
  const nums = await Promise.all([count('review_videos', 'is_active', true), count('events', 'is_active', true)]);
  const cards = [['play', nums[0], 'ভিডিও'], ['cal', nums[1], 'ইভেন্ট']].filter(x => x[1] > 0).map(([i, n, t]) => [i, n.toLocaleString('bn-BD'), t]);
  if (s.stat1_value) cards.splice(1, 0, ['users', s.stat1_value, s.stat1_label || '']);
  cards.forEach(([i, n, t]) => { const d = el('div'); d.append(icon(i), el('b', null, n), el('span', null, t)); $('hstats').append(d); });
  $('hstats').hidden = !cards.length;

  /* ---- the admin sees a way into the panel ---- */
  sb.auth.getUser().then(async ({ data: { user } }) => {
    if (!user || !(await sb.rpc('has_role', { r: 'super_admin' })).data) return;
    const a = el('a', 'nav-cta', '⚙ অ্যাডমিন প্যানেল'); a.href = 'admin.html'; document.querySelector('.nav-links').append(a);
  });

  /* ---- extra sections, theme, order ---- */
  await extras(s);

  /* ---- two-colour headings and slider arrows ---- */
  document.querySelectorAll('.hero h1, .sec-head h2').forEach(twoTone);
  if ($('course-grid').children.length < 2) document.querySelector('.arrows')?.remove();
  document.querySelectorAll('.arrows button').forEach(b => { b.onclick = () => $('course-grid').scrollBy({ left: b.dataset.go * 300, behavior: 'smooth' }); });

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

  /* 25-day course: settings first, the published course record fills the gaps */
  const published = await list(sb.from('courses').select('*').eq('is_published', true));
  const course = mainCourse(published, await list(sb.from('batches').select('course_id')));
  (s.course25_topics || '').split('\n').map(x => x.trim()).filter(Boolean).forEach(x => $('c25-topics').append(el('li', null, x)));
  const fee = s.course25_fee || (course?.fee_bdt != null ? '৳' + Number(course.fee_bdt).toLocaleString('bn-BD') : '');
  [['কোর্স ফি', fee], ['মেয়াদ', '২৫ দিন'], ['ক্লাসের সময়', s.course25_time], ['সার্টিফিকেট', s.course25_certificate]]
    .forEach(([k, v]) => { if (v) { const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); $('c25-facts').append(d); } });
  // the course shows a video, not a picture
  const video = s.course25_video || course?.video_url || s.campaign_video_url;
  if (video) {
    const box = $('c25-video');
    box.classList.toggle('reel', fbReel(video));
    if (fbVideo(video)) box.replaceChildren(fbFrame(video));
    else {
      const play = el('div', 'cv-play'), thumb = videoThumb(video);
      if (thumb) play.append(img(thumb));
      play.append(el('span', 'play', '▶')); play.tabIndex = 0; play.setAttribute('role', 'button'); play.setAttribute('aria-label', 'কোর্সের ভিডিও চালান');
      play.onclick = () => box.replaceChildren(embedNode(video, true));
      play.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play.click(); } };
      box.replaceChildren(play);
    }
  }
  // the same video must not appear twice on the page
  if (!s.course25_video || s.course25_video === s.campaign_video_url) $('sec-cv').remove();
  const classes = (s.course25_classes || '').split('\n').map(x => x.trim()).filter(Boolean);
  classes.forEach(x => { const li = el('li'); li.append(icon('play'), el('span', null, x)); $('c25-classes').append(li); });
  if (classes.length) $('c25-classbox').hidden = false;
  if (isLink(s.course25_pdf)) { $('c25-pdf').firstElementChild.href = s.course25_pdf; $('c25-pdf').hidden = false; }

  /* achievements: only numbers the admin typed in */
  [1, 2, 3].forEach(i => {
    if (!s[`stat${i}_value`]) return;
    const d = el('div'), b = el('b', null, s[`stat${i}_value`]);
    d.append(icon(['users', 'video', 'star'][i - 1]), b, el('span', null, s[`stat${i}_label`] || ''));
    $('ach-row').append(d); $('sec-ach').hidden = false; countUp(b);
  });
  if (s.email) { const a = $('f-mail'); a.textContent = s.email; a.href = 'mailto:' + s.email; a.hidden = false; }
  if (isLink(s.telegram_url)) { $('f-tg').href = s.telegram_url; $('f-tg').hidden = false; }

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
  calendar(await list(sb.from('events').select('*').eq('is_active', true)), await schedule(), kinds);

  const faqs = await list(sb.from('faqs').select('*').eq('is_active', true).order('sort_order'));
  faqs.forEach(f => { const d = el('details', 'faq'); d.append(el('summary', null, f.question), el('p', 'pre', f.answer)); $('faq-list').append(d); });
  if (faqs.length) $('sec-faq').hidden = false;

  /* section order + show/hide (only after 04 SQL, which adds the 'library' row) */
  const secs = await list(sb.from('homepage_sections').select('*').order('sort_order'));
  if (secs.some(x => x.section_key === 'library')) {
    const c25 = secs.find(x => x.section_key === 'course25');
    // the owner card stays above the course; the admin can still switch it off
    if (secs.some(x => x.section_key === 'raqi' && !x.is_enabled)) $('raqi').classList.add('off');
    if (c25 && !c25.is_enabled) $('sec-c25').classList.add('off');
    // HTML order is the default (10, 20, 30...); a saved row overrides it
    [...document.querySelectorAll('[data-sec]')].map((node, i) => {
      // patient videos follow the course review videos until they get their own row (06 SQL)
      const row = secs.find(x => x.section_key === node.dataset.sec) || (node.dataset.sec === 'patient_videos' ? secs.find(x => x.section_key === 'student_videos') : null);
      if (row) node.classList.toggle('off', !row.is_enabled);
      // an untouched campaign video (old default 10) now sits after the introduction
      const at = row ? (node.dataset.sec === 'campaign_video' && row.sort_order === 10 ? 55 : row.sort_order) : (i + 1) * 10;
      return { node, at: node.dataset.sec === 'why' ? 148 : at };
    }).sort((a, b) => a.at - b.at).forEach(x => $('main').append(x.node));
  }

  /* header menu managed from admin (only when rows exist) */
  const menu = await list(sb.from('navigation_menus').select('*').eq('is_active', true).order('sort_order'));
  const ok = u => /^(https:\/\/|[\w-]+\.html([?#][\w=&%.-]*)?|#[\w-]+)$/.test(u || '');
  if (menu.some(m => ok(m.url))) {
    const nav = $('nav-links'), keep = nav.querySelector('.nav-cta');
    nav.replaceChildren(...menu.filter(m => ok(m.url)).map(m => { const a = el('a', null, m.label); a.href = m.url; return a; }), keep);
  }

  /* hero slider */
  const slides = await list(sb.from('hero_slides').select('*').eq('is_active', true).order('sort_order'));
  if (slides.length) heroSlider(slides);
}

function heroSlider(slides) {
  const title = document.querySelector('.hero h1'), sub = document.querySelector('.hero-sub'), ayah = document.querySelector('.bismillah');
  const first = { t: title.textContent, s: sub.textContent, a: ayah.textContent };
  // slide photos fade behind the text; the portrait stays the owner's photo
  const base = document.querySelector('.hero-bg-img');
  const photos = slides.map(x => {
    if (!isLink(x.image_url)) return null;
    const i = el('img', 'hero-slide'); i.alt = ''; i.src = x.image_url; base.after(i); return i;
  });
  if (photos.some(Boolean)) $('hero').classList.add('has-photo');
  let n = 0, timer;
  const show = i => {
    n = i; const x = slides[i];
    title.textContent = x.title || first.t; twoTone(title); sub.textContent = x.subtitle || first.s; ayah.textContent = x.ayah_arabic || first.a;
    $('ayah-tr').textContent = x.ayah_translation || ''; $('ayah-tr').hidden = !x.ayah_translation;
    const on = photos[i] || photos.find(Boolean);
    photos.forEach(p => p && p.classList.toggle('on', p === on));
    [...$('dots').children].forEach((d, k) => d.classList.toggle('on', k === i));
  };
  const play = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show((n + 1) % slides.length), 5000); };
  if (slides.length > 1) {
    slides.forEach((_, i) => { const d = el('button'); d.setAttribute('aria-label', 'স্লাইড ' + (i + 1)); d.onclick = () => { show(i); play(); }; $('dots').append(d); });
    play();
  }
  show(0);
}

function calendar(events, classes, kinds) {
  const items = [
    ...events.filter(e => e.starts_at).map(e => ({ at: new Date(e.starts_at), title: e.title, tag: kinds[e.kind], link: e.link_url })),
    ...classes.map(c => ({ at: new Date(c.starts_at), title: c.title, tag: c.status === 'live' ? 'এখন লাইভ' : 'ক্লাস', link: c.zoom_url, live: c.status === 'live' }))
  ].sort((a, b) => a.at - b.at);
  const next = items.find(i => i.live) || items.find(i => i.at >= Date.now() - 36e5);
  if (next && next.at > Date.now()) {
    const box = el('div', 'count'); $('nx-when').after(box);
    const tick = () => {
      const m = Math.max(0, Math.floor((next.at - Date.now()) / 6e4));
      box.replaceChildren(...[[Math.floor(m / 1440), 'দিন'], [Math.floor(m / 60) % 24, 'ঘণ্টা'], [m % 60, 'মিনিট']].map(([n, t]) => { const d = el('div'); d.append(el('b', null, n.toLocaleString('bn-BD')), el('small', null, t)); return d; }));
    };
    tick(); setInterval(tick, 30000);
  }
  if (next) {
    $('nx-tag').textContent = next.tag || 'পরবর্তী আয়োজন'; $('nx-title').textContent = next.title;
    $('nx-when').textContent = next.at.toLocaleString('bn-BD', { dateStyle: 'full', timeStyle: 'short' });
    if (isLink(next.link)) { const a = $('nx-link'); a.href = next.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'যোগ দিন →'; }
  }
  let month = new Date(); month.setDate(1);
  const draw = () => {
    const box = $('cal'); box.innerHTML = '';
    $('cal-title').textContent = month.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' });
    ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'].forEach(d => box.append(el('small', null, d)));
    for (let i = 0; i < month.getDay(); i++) box.append(el('span'));
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= total; d++) {
      const day = new Date(month.getFullYear(), month.getMonth(), d).toDateString();
      const here = items.filter(i => i.at.toDateString() === day);
      const c = el('span', [day === new Date().toDateString() ? 'today' : '', here.length ? 'has' : ''].join(' ').trim(), d.toLocaleString('bn-BD'));
      if (here.length) c.title = here.map(i => i.title).join(', ');
      box.append(c);
    }
  };
  $('cal-prev').onclick = () => { month.setMonth(month.getMonth() - 1); draw(); };
  $('cal-next').onclick = () => { month.setMonth(month.getMonth() + 1); draw(); };
  draw();
}

// 1,000+ style values count up when they scroll into view
function countUp(node) {
  const text = node.textContent, m = text.match(/^(\D*)([\d,]+)(.*)$/);
  if (!m || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const end = +m[2].replace(/,/g, '');
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1200); node.textContent = k < 1 ? m[1] + Math.round(end * k).toLocaleString('en') + m[3] : text; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }).observe(node);
}

$('news').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('subscribers').insert({ email: $('news-em').value.trim().toLowerCase() }); // no select: visitors cannot read the list
  $('news-msg').textContent = !error || error.code === '23505' ? 'ধন্যবাদ! আপনি যুক্ত হয়েছেন ✓' : 'এখন যুক্ত করা যাচ্ছে না, পরে চেষ্টা করুন।';
  if (!error) e.target.reset();
};

function twoTone(node) {
  const words = node.textContent.trim().split(/\s+/);
  if (words.length < 2) return;
  const cut = Math.ceil(words.length / 2);
  node.replaceChildren(el('em', null, words.slice(0, cut).join(' ')), ' ' + words.slice(cut).join(' '));
}

// enrolled students read their own rows (with Zoom link); visitors get dates and titles from 09 SQL
let scheduleRows;
function schedule() {
  return scheduleRows ||= (async () => {
    const [own, pub] = await Promise.all([
      sb.from('class_sessions').select('*,batches(name,courses(title))').neq('status', 'cancelled').order('starts_at'),
      sb.rpc('public_schedule')]);
    const key = c => Date.parse(c.starts_at) + c.title, mine = own.data || [], seen = new Set(mine.map(key));
    return [...mine, ...(pub.data || []).filter(c => !seen.has(key(c)))].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  })();
}

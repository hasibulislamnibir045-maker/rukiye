// ---- video helpers (YouTube / Drive / direct) ----
const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
const driveId = u => (u.match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/) || []).slice(1).find(Boolean);
const isDirectVideo = u => /\.(mp4|webm|ogg)(\?|$)/.test(u);

// ---- Facebook (public videos and reels). Short fb.watch / share links cannot be embedded, so they open as links.
const fbVideo = u => /^https:\/\/((www|web|m)\.)?facebook\.com\/(watch\/?\?(.*&)?v=\d+|reel\/\d+|[\w.-]+\/videos\/|video\.php\?(.*&)?v=\d+)/.test(u || '');
const fbReel = u => /facebook\.com\/reel\//.test(u || '');

function fbFrame(url, autoplay) {
  const f = document.createElement('iframe');
  f.src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=${autoplay ? 'true' : 'false'}`;
  f.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
  f.allowFullscreen = true; f.loading = 'lazy'; f.title = 'Facebook ভিডিও';
  // tell the player how wide its box is, so it fits small phone cards
  requestAnimationFrame(() => {
    const w = f.clientWidth, h = f.clientHeight;
    if (!w) return;
    const k = Math.min(1, w / 240);
    if (k < 1) Object.assign(f.style, { width: w / k + 'px', height: h / k + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
    f.src += '&width=' + Math.round(w / k);
  });
  return f;
}

// Review grid: a Facebook video plays inside its card (its own picture shows); others use the thumbnail card.
function videoTile(v) {
  if (!fbVideo(v.video_url)) return videoCard(v);
  const card = document.createElement('div'); card.className = 'v-card v-live' + (fbReel(v.video_url) ? ' reel' : '');
  const th = document.createElement('div'); th.className = 'v-thumb'; th.append(fbFrame(v.video_url));
  card.append(th, videoMeta(v));
  return card;
}

function videoMeta(v) {
  const meta = document.createElement('div'); meta.className = 'v-meta';
  const b = document.createElement('b'); b.textContent = v.title || 'রিভিউ ভিডিও';
  meta.append(b);
  if (v.person_name) { const s = document.createElement('small'); s.textContent = v.person_name + (v.designation ? ' · ' + v.designation : ''); meta.append(s); }
  if (v.quote) { const q = document.createElement('span'); q.className = 'v-quote'; q.textContent = '“' + v.quote + '”'; meta.append(q); }
  return meta;
}

function videoThumb(url, fallbackThumb) {
  if (fallbackThumb) return fallbackThumb;
  const id = ytId(url);
  if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return null; // CSS gradient fallback
}

function embedNode(url, autoplay) {
  const id = ytId(url);
  if (id) {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=${autoplay?1:0}&rel=0`;
    f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    return f;
  }
  if (fbVideo(url)) return fbFrame(url, autoplay);
  const d = driveId(url);
  if (d && /drive\.google\.com/.test(url)) {
    const f = document.createElement('iframe');
    f.src = `https://drive.google.com/file/d/${d}/preview`;
    f.allowFullscreen = true;
    return f;
  }
  if (isDirectVideo(url)) {
    const v = document.createElement('video');
    v.controls = true; v.src = url;
    if (autoplay) v.play().catch(() => {});
    return v;
  }
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = 'ভিডিও লিংক খুলুন →';
  a.style.cssText = 'display:grid;place-items:center;height:100%;color:#C6A15B;font-weight:700';
  return a;
}

function videoCard(v, onclick) {
  const card = document.createElement('div');
  card.className = 'v-card';
  const th = document.createElement('div');
  th.className = 'v-thumb';
  const src = videoThumb(v.video_url, v.thumb_url);
  if (src) { const i = document.createElement('img'); i.loading = 'lazy'; i.src = src; i.alt = ''; th.append(i); }
  const p = document.createElement('span'); p.className = 'play'; p.textContent = '▶';
  th.append(p);
  const meta = videoMeta(v);
  card.append(th, meta);
  card.tabIndex = 0; card.setAttribute('role', 'button');
  card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); } };
  card.onclick = onclick || (() => openVideoModal(v.video_url, v.title));
  return card;
}

function openVideoModal(url, title) {
  let d = document.getElementById('vmodal');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'vmodal';
    d.innerHTML = '<div class="cv-inner" style="width:min(92vw,860px)"></div><form method="dialog" style="text-align:center;margin-top:10px"><button class="btn-s">বন্ধ করুন</button></form>';
    d.style.cssText = 'border:2px solid #C6A15B;border-radius:18px;padding:14px;background:#064E3B';
    d.addEventListener('close', () => { d.querySelector('.cv-inner').innerHTML = ''; }); // stop playback
    document.body.append(d);
  }
  const box = d.querySelector('.cv-inner'); box.innerHTML = '';
  box.classList.toggle('reel', fbReel(url));
  box.append(embedNode(url, true));
  d.showModal();
}

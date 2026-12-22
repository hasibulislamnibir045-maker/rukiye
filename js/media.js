const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
const driveId = u => (u.match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/) || []).slice(1).find(Boolean);
const providerOf = u => ytId(u) ? 'youtube' : /drive\.google\.com/.test(u) ? 'drive' : /r2\.dev|r2\.cloudflarestorage|archive\.org/.test(u) ? 'r2' : 'other';
function mediaNode(m) {
  const u = m.url, w = document.createElement('div'); w.className = 'media';
  if (!/^https:\/\//.test(u)) return w;
  if (m.title) { const t = document.createElement('b'); t.textContent = m.title; w.append(t); }
  let n;
  if (ytId(u)) { n = document.createElement('iframe'); n.src = 'https://www.youtube-nocookie.com/embed/' + ytId(u); n.allowFullscreen = true; n.className = 'vid'; }
  else if (/^https:\/\/((www|web|m)\.)?facebook\.com\/(watch|reel\/|[\w.-]+\/videos\/|video\.php)/.test(u)) { n = document.createElement('iframe'); n.src = 'https://www.facebook.com/plugins/video.php?show_text=false&href=' + encodeURIComponent(u); n.allow = 'encrypted-media; picture-in-picture'; n.allowFullscreen = true; n.className = 'vid'; }
  else if (/drive\.google\.com/.test(u) && driveId(u)) { n = document.createElement('iframe'); n.src = 'https://drive.google.com/file/d/' + driveId(u) + '/preview'; n.className = m.kind === 'audio' ? 'aud' : 'vid'; }
  else if (m.kind === 'audio') { n = document.createElement('audio'); n.controls = true; n.preload = 'none'; n.src = u; }
  else if (m.kind === 'image') { n = document.createElement('img'); n.src = u; n.alt = m.title || ''; n.loading = 'lazy'; n.style.maxWidth = '100%'; }
  else { n = document.createElement('a'); n.href = u; n.target = '_blank'; n.rel = 'noopener'; n.textContent = { pdf: '📄 PDF খুলুন', file: '📎 ফাইল ডাউনলোড করুন', link: '🔗 লিংক খুলুন' }[m.kind] || 'খুলুন / ডাউনলোড করুন'; }
  w.append(n); return w;
}

(async () => {
  const { data } = await sb.from('site_settings').select('key,value');
  const s = Object.fromEntries((data || []).map(r => [r.key, r.value || '']));

  document.querySelectorAll('[data-text]').forEach(el => { if (s[el.dataset.text]) el.textContent = s[el.dataset.text]; });
  document.querySelectorAll('[data-img]').forEach(el => { const v = s[el.dataset.img]; if (v) { el.src = v; el.hidden = false; } });
  document.querySelectorAll('[data-show-if]').forEach(el => { el.hidden = !el.dataset.showIf.split(',').some(k => s[k]); });

  if (s.site_name) document.title = s.site_name;
  if (s.phone) document.getElementById('phone-line').textContent = 'ফোন: ' + s.phone;
  if (s.whatsapp) { const a = document.getElementById('wa'); a.href = 'https://wa.me/' + encodeURIComponent(s.whatsapp); a.hidden = false; }
  if (s.map_url) { const a = document.getElementById('map'); a.href = s.map_url; a.hidden = false; }

  const { data: services } = await sb.from('services').select('id,title,description').eq('is_active', true);
  if (services && services.length) {
    const grid = document.getElementById('svc-grid');
    services.forEach(v => {
      const c = document.createElement('div'); c.className = 'card';
      const h = document.createElement('h3'); h.textContent = v.title;
      const p = document.createElement('p'); p.textContent = v.description || '';
      c.append(h, p); grid.append(c);
    });
    document.getElementById('services').hidden = false;
  }

  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .12 });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
})();

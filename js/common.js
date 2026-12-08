// Small helpers shared by the public pages, plus the phone bottom bar
const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const isLink = u => /^https:\/\//.test(u || '');
const img = (src, c) => { const i = el('img', c); i.src = src; i.alt = ''; i.loading = 'lazy'; return i; };

(() => {
  const bar = el('nav', 'tabbar'); bar.setAttribute('aria-label', 'দ্রুত মেনু');
  const here = location.pathname.split('/').pop() || 'index.html';
  [['index.html', '⌂', 'হোম'], ['knowledge.html', '📖', 'লাইব্রেরি'], ['courses.html', '🎓', 'কোর্স'], ['appointment.html', '🗓', 'অ্যাপয়েন্টমেন্ট'], ['dashboard.html', '👤', 'আমার']]
    .forEach(([href, icon, label]) => {
      const a = el('a'); a.href = href; if (href === here) a.setAttribute('aria-current', 'page');
      const s = el('span', null, icon); s.setAttribute('aria-hidden', 'true'); a.append(s, label); bar.append(a);
    });
  document.body.append(bar);
})();

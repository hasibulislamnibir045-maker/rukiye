// Islamic header, animated background and phone bottom bar for login/course/student pages.
(() => {
  const n = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const here = location.pathname.split('/').pop() || 'index.html';
  const bg = n('div', 'pbg'); bg.setAttribute('aria-hidden', 'true');
  ['c1', 'c2', 'c3'].forEach(k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 60 60'); s.setAttribute('class', 'moon ' + k);
    const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', 'M30 4a26 26 0 1 0 22 40A20 20 0 1 1 30 4z'); s.append(p); bg.append(s); });
  document.body.classList.add('portal'); document.body.prepend(bg);

  const old = document.querySelector('nav.top');
  if (old) {
    const head = n('header', 'phead noprint'), bar = n('div', 'pbar');
    const brand = n('a', 'pbrand'); brand.href = 'index.html'; const ic = n('i'); ic.append(icon('book'));
    const name = n('span', null, 'রুকইয়াহ শরইয়াহ হেলিং সেন্টার'); brand.append(ic, name);
    const links = n('nav', 'plinks');
    [['index.html', 'হোম'], ['courses.html', 'কোর্স'], ['knowledge.html', 'লাইব্রেরি'], ['appointment.html', 'অ্যাপয়েন্টমেন্ট']].forEach(([h, t]) => { const a = n('a', h === here ? 'on' : null, t); a.href = h; links.append(a); });
    const me = n('a', 'pcta', 'লগইন'); me.href = 'login.html'; links.append(me);
    bar.append(brand, links); head.append(bar); old.replaceWith(head);
    if (window.sb) {
      sb.from('site_settings').select('value').eq('key', 'site_name').then(r => { const v = r.data?.[0]?.value; if (v) name.textContent = v; });
      sb.auth.getUser().then(({ data: { user } }) => { if (user) { me.textContent = 'আমার ড্যাশবোর্ড'; me.href = 'dashboard.html'; } });
    }
  }
  if (!document.body.classList.contains('auth')) {
    const tab = n('nav', 'ptab noprint'); tab.setAttribute('aria-label', 'দ্রুত মেনু');
    [['index.html', 'home', 'হোম'], ['knowledge.html', 'book', 'লাইব্রেরি'], ['courses.html', 'cert', 'কোর্স'], ['appointment.html', 'cal', 'অ্যাপয়েন্টমেন্ট'], ['dashboard.html', 'users', 'আমার']].forEach(([h, i, t]) => {
      const a = n('a'); a.href = h; if (h === here) a.setAttribute('aria-current', 'page'); a.append(icon(i), n('span', null, t)); tab.append(a); });
    document.body.append(tab);
  }
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .05 })
    .observe(document.body);
})();

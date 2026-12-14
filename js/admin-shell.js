// Sidebar, top bar and super-admin check shared by every admin page.
// This is only the screen gate; the database (RLS) is what really protects the data.
(() => {
  const menu = [
    ['', [['admin.html', 'chart', 'ড্যাশবোর্ড']]],
    ['ওয়েবসাইট', [['admin-settings.html', 'gear', 'সেটিংস'], ['admin-site.html', 'layout', 'হোমপেজ ও সেবা'], ['admin-content.html', 'book', 'রিভিউ ও লাইব্রেরি'], ['admin-library.html', 'book', 'লাইব্রেরি ফোল্ডার'], ['admin-videos.html', 'video', 'ভিডিও']]],
    ['শিক্ষা', [['admin-courses.html', 'users', 'কোর্স ও ভর্তি'], ['admin-lessons.html', 'play', 'ক্লাস ও PDF'], ['admin-office.html?s=class', 'cal', 'ক্লাস ক্যালেন্ডার'], ['admin-certs.html', 'cert', 'সার্টিফিকেট']]],
    ['ব্যবস্থাপনা', [['admin-office.html', 'money', 'অফিস ও হিসাব']]]
  ];
  const here = location.pathname.split('/').pop() || 'admin.html';
  const node = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const side = node('aside', 'side'), logo = node('div', 'logo');
  logo.append(icon('book'), node('span', null, 'সুপার অ্যাডমিন প্যানেল')); side.append(logo);
  let title = 'অ্যাডমিন';
  menu.forEach(([group, items]) => {
    if (group) side.append(node('small', 'grp', group));
    items.forEach(([href, ic, label]) => {
      const a = node('a', href === here ? 'on' : null); a.href = href; a.append(icon(ic), node('span', null, label)); side.append(a);
      if (href === here) title = label;
    });
  });
  const top = node('header', 'atop'), left = node('div'), acts = node('div', 'acts');
  left.append(node('h1', null, title), node('small', null, new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })));
  const view = node('a', 'chip'); view.href = 'index.html'; view.append(icon('globe'), node('span', null, 'ওয়েবসাইট দেখুন'));
  const out = node('button', 'chip'); out.append(icon('out'), node('span', null, 'লগআউট'));
  out.onclick = async () => { await sb.auth.signOut(); location.href = 'login.html?next=admin.html'; };
  acts.append(view, out); top.append(left, acts);
  document.body.classList.add('ashell'); document.body.prepend(side, top);
  side.querySelector('a.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  // show every status message as a toast, so it is seen even when the page is scrolled
  const msg = document.getElementById('msg');
  if (msg) {
    const toast = node('div', 'toast'); toast.setAttribute('aria-hidden', 'true'); document.body.append(toast);
    let timer;
    new MutationObserver(() => {
      if (!msg.textContent) return;
      toast.textContent = msg.textContent; toast.classList.add('on');
      clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('on'), 3500);
    }).observe(msg, { childList: true, characterData: true, subtree: true });
  }

  (async () => {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return location.href = 'login.html?next=' + here;
    const { data, error } = await sb.rpc('has_role', { r: 'super_admin' });
    if (error || data !== false) return;
    const box = node('div', 'card denied');
    box.append(node('h2', null, 'প্রবেশাধিকার নেই'), node('p', null, 'এই প্যানেল শুধু সুপার অ্যাডমিনের জন্য। (' + (user.email || '') + ')'));
    document.querySelectorAll('body>.wrap,body>.adm').forEach(x => x.remove());
    document.body.append(box);
  })();
})();

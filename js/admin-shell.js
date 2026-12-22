// Sidebar, top bar and super-admin check shared by every admin page.
// This is only the screen gate; the database (RLS) is what really protects the data.
(() => {
  const post = t => 'admin-post.html?type=' + t;
  const menu = [
    ['', [['admin.html', '📊', 'ড্যাশবোর্ড']]],
    ['কোর্স ও ক্লাস', [['admin-courses.html', '🎓', 'কোর্স ও ভর্তি'], ['admin-lessons.html', '🎬', 'ভিডিও, PDF, অ্যাসাইনমেন্ট'], ['admin-office.html?s=class', '📅', 'রুটিন ও ক্যালেন্ডার'], ['admin-certs.html', '🏅', 'সার্টিফিকেট']]],
    ['ইসলামিক লাইব্রেরি', [[post('surah'), '📖', 'সূরা'], [post('ayat'), '🕌', 'আয়াত'], [post('dua'), '🤲', 'দোয়া'], [post('ruqyah'), '📝', 'রুকইয়াহ আর্টিকেল'], [post('protection'), '🛡️', 'সুরক্ষার আমল'], [post('hijama'), '🩺', 'হিজামা'], [post('audio'), '🎧', 'অডিও'], [post('masail'), '❓', 'মাসআলা'], [post('misc'), '🗂️', 'বিবিধ'], ['admin-library.html', '📁', 'ফোল্ডার ও ফাইল']]],
    ['ওয়েবসাইট', [['admin-settings.html', '⚙️', 'সেটিংস'], ['admin-site.html', '🖼️', 'হোমপেজ ও সেবা'], ['admin-videos.html', '▶️', 'ভিডিও রিভিউ'], ['admin-content.html', '✍️', 'লিখিত রিভিউ ও বিভাগ']]],
    ['ব্যবস্থাপনা', [['admin-office.html', '💰', 'অফিস ও হিসাব']]]
  ];
  const here = location.pathname.split('/').pop() || 'admin.html', full = here + location.search;
  const node = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const side = node('aside', 'side'), logo = node('div', 'logo'), scrim = node('div', 'scrim');
  logo.append(icon('book'), node('span', null, 'সুপার অ্যাডমিন প্যানেল')); side.append(logo);
  let title = 'অ্যাডমিন';
  const all = menu.flatMap(m => m[1]), active = all.find(i => i[0] === full) || all.find(i => i[0] === here);
  menu.forEach(([group, items]) => {
    if (group) side.append(node('small', 'grp', group));
    items.forEach(item => {
      const [href, ic, label] = item, a = node('a', item === active ? 'on' : null); a.href = href; a.append(node('span', 'em', ic), node('span', null, label)); side.append(a);
      if (item === active) title = label;
    });
  });
  const top = node('header', 'atop'), left = node('div'), acts = node('div', 'acts'), burger = node('button', 'burger', '☰');
  burger.type = 'button'; burger.setAttribute('aria-label', 'মেনু');
  burger.onclick = () => side.classList.add('open'); scrim.onclick = () => side.classList.remove('open');
  left.append(node('h1', null, title), node('small', null, new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })));
  const view = node('a', 'chip'); view.href = 'index.html'; view.append(icon('globe'), node('span', null, 'ওয়েবসাইট দেখুন'));
  const out = node('button', 'chip'); out.append(icon('out'), node('span', null, 'লগআউট'));
  out.onclick = async () => { await sb.auth.signOut(); location.href = 'login.html?next=admin.html'; };
  acts.append(view, out); top.append(burger, left, acts);
  document.body.classList.add('ashell'); document.body.prepend(side, scrim, top);
  side.querySelector('a.on')?.scrollIntoView({ block: 'nearest' });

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

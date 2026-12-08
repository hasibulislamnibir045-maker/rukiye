(async () => {
  const box = $('content'), slug = new URLSearchParams(location.search).get('slug');
  const say = t => { box.innerHTML = ''; box.append(el('p', 'center', t)); };
  let q = sb.from('blogs').select('*').eq('is_published', true);
  q = slug ? q.eq('slug', slug) : q.order('published_at', { ascending: false });
  const { data, error } = await q;
  if (error) return say('লেখা আনা যায়নি। আবার চেষ্টা করুন।');
  const rows = data.filter(b => !b.published_at || new Date(b.published_at) <= new Date()); // scheduled posts wait
  if (!rows.length) return say(slug ? 'লেখাটি পাওয়া যায়নি।' : 'শিগগিরই নতুন লেখা আসবে ইনশাআল্লাহ।');
  box.innerHTML = '';
  const date = b => (b.published_at ? new Date(b.published_at).toLocaleDateString('bn-BD') : '');
  if (slug) {
    const b = rows[0]; document.title = b.title;
    box.append(el('h1', null, b.title), el('p', 'small', date(b)));
    if (isLink(b.cover_url)) box.append(img(b.cover_url, 'card-img'));
    box.append(el('div', 'pre article', b.content || b.excerpt || ''));
    const a = el('a', 'more', '← সব লেখা'); a.href = 'blog.html'; box.append(a);
    return;
  }
  box.append(el('h1', null, 'ব্লগ ও ইসলামিক আর্টিকেল'));
  rows.forEach(b => {
    const a = el('a', 'card plain'); a.href = 'blog.html?slug=' + encodeURIComponent(b.slug);
    if (isLink(b.cover_url)) a.append(img(b.cover_url, 'card-img'));
    a.append(el('h3', null, b.title), el('p', null, b.excerpt || ''), el('p', 'small', date(b)));
    box.append(a);
  });
})();

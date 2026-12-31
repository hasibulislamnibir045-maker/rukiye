(async () => {
  const box = document.getElementById('dash');
  const h = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids.filter(k => k != null)); return e; };
  const link = (href, c, ...kids) => { const a = h('a', c, ...kids); a.href = href; return a; };
  const bn = n => Number(n || 0).toLocaleString('bn-BD');
  const greet = () => { const hr = new Date().getHours(); return hr < 12 ? 'সুপ্রভাত' : hr < 16 ? 'শুভ দুপুর' : hr < 19 ? 'শুভ বিকেল' : 'শুভ সন্ধ্যা'; };
  const failed = [];
  const rows = async (name, q) => { const { data, error } = await q; if (error) failed.push(`${name}: ${error.message}`); return data || []; };

  const [items, cats, audios, masail, lessons, profiles, enroll, courses, appts, sessions, payments, subs] = await Promise.all([
    rows('knowledge_items', sb.from('knowledge_items').select('category_id')),
    rows('islamic_categories', sb.from('islamic_categories').select('id,slug,parent_id')),
    rows('audio_library', sb.from('audio_library').select('id')),
    rows('masail', sb.from('masail').select('id')),
    rows('lessons', sb.from('lessons').select('id')),
    rows('profiles', sb.from('profiles').select('full_name,phone,created_at').order('created_at', { ascending: false })),
    rows('enrollments', sb.from('enrollments').select('status,created_at')),
    rows('courses', sb.from('courses').select('is_published')),
    rows('appointments', sb.from('appointments').select('*').order('created_at', { ascending: false })),
    rows('class_sessions', sb.from('class_sessions').select('title,starts_at,status').gte('starts_at', new Date().toISOString()).order('starts_at')),
    rows('payments', sb.from('payments').select('amount_bdt,status')),
    rows('subscribers', sb.from('subscribers').select('email'))
  ]);

  const today = new Date().toDateString();
  const revenue = payments.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
  const kpis = [
    ['users', 'নিবন্ধিত ব্যবহারকারী', bn(profiles.length), 'admin-office.html', '#0f766e', '#115e59'],
    ['check', 'ভর্তির আবেদন বাকি', bn(enroll.filter(e => e.status === 'pending').length), 'admin-courses.html', '#d97706', '#b45309'],
    ['book', 'চালু কোর্স', bn(courses.filter(c => c.is_published).length), 'admin-courses.html', '#2563eb', '#1e40af'],
    ['heart', 'অ্যাপয়েন্টমেন্ট অপেক্ষায়', bn(appts.filter(a => a.status === 'pending').length), 'admin-site.html', '#db2777', '#9d174d'],
    ['cal', 'আজকের অ্যাপয়েন্টমেন্ট', bn(appts.filter(a => { const d = a.scheduled_at || a.preferred_date; return d && new Date(d).toDateString() === today; }).length), 'admin-site.html', '#7c3aed', '#5b21b6'],
    ['play', 'আসন্ন ক্লাস', bn(sessions.length), 'admin-office.html?s=class', '#0891b2', '#155e75'],
    ['money', 'পরিশোধিত আয়', '৳' + bn(revenue), 'admin-office.html?s=pay', '#059669', '#065f46'],
    ['mail', 'নিউজলেটার গ্রাহক', bn(subs.length), 'admin-office.html?s=subs', '#64748b', '#334155']
  ];
  const cards = kpis.map(([ic, label, value, href, a, b], i) => {
    const c = link(href, 'kpi', icon(ic), h('div', null, h('b', null, value), h('span', null, label)));
    c.style.setProperty('--a', a); c.style.setProperty('--b', b); c.style.animationDelay = i * 60 + 'ms'; return c;
  });

  // last 14 days: new enrollments + appointment requests
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d.toDateString(); });
  const per = days.map(d => [...enroll, ...appts].filter(x => new Date(x.created_at).toDateString() === d).length);
  const max = Math.max(1, ...per);
  const bars = h('div', 'bars', ...per.map((n, i) => { const b = h('i'); b.style.height = n / max * 100 + '%'; b.title = `${new Date(days[i]).toLocaleDateString('bn-BD')}: ${bn(n)}`; b.style.animationDelay = i * 40 + 'ms'; return b; }));

  const kinds = [['pending', 'অপেক্ষায়', '#d97706'], ['approved', 'অনুমোদিত', '#0f766e'], ['completed', 'সম্পন্ন', '#2563eb'], ['rejected', 'প্রত্যাখ্যাত', '#dc2626'], ['cancelled', 'বাতিল', '#94a3b8']];
  let at = 0;
  const stops = kinds.map(([k, , color]) => { const from = at; at += appts.filter(a => a.status === k).length / (appts.length || 1) * 360; return `${color} ${from}deg ${at}deg`; });
  const pie = h('div', 'pie'); pie.style.background = appts.length ? `conic-gradient(${stops.join(',')})` : '#e2e8e3';
  const legend = h('div', null, ...kinds.map(([k, label, color]) => { const dot = h('i'); dot.style.background = color; return h('span', null, dot, `${label}: ${bn(appts.filter(a => a.status === k).length)}`); }));

  const list = (items, empty) => items.length ? items.map(([a, b]) => h('div', 'li', h('span', null, a), h('b', null, b))) : [h('p', null, empty)];
  const panel = (title, ...kids) => h('div', 'card', h('h3', null, title), ...kids);

  const inside = slug => { const top = cats.find(c => c.slug === slug); return top ? items.filter(i => { const c = cats.find(x => x.id === i.category_id); return c && (c.id === top.id || c.parent_id === top.id); }).length : 0; };
  const tiles = list => h('div', 'tiles', ...list.map(([href, em, label, count]) => link(href, null, h('i', null, em), h('span', null, label), count == null ? null : h('small', null, bn(count) + 'টি'))));
  const post = (type, em, label, count) => ['admin-post.html?type=' + type, em, label, count];
  const waiting = enroll.filter(e => e.status === 'pending').length;

  box.replaceChildren(...[
    h('div', 'banner', h('small', null, new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })), h('h2', null, 'আসসালামু আলাইকুম, ' + greet()), h('p', null, 'কোর্স, ক্লাস, রুটিন আর লাইব্রেরি এক জায়গা থেকে।')),
    failed.length ? h('p', 'err', `কিছু তথ্য আনা যায়নি (${failed.join('; ')})। Supabase SQL Editor-এ 12_access_and_admin.sql run করুন।`) : null,
    waiting ? link('admin-courses.html', 'alertbar', `⏳ ${bn(waiting)}টি ভর্তির আবেদন অনুমোদনের অপেক্ষায় →`) : null,
    h('div', 'kpis', ...cards),
    h('h3', 'sech', 'কোর্স ও ক্লাস'),
    tiles([['admin-courses.html', '🎓', 'কোর্স ও ভর্তি'], ['admin-office.html?s=class', '📅', 'রুটিন', sessions.length], ['admin-lessons.html', '🎬', 'ভিডিও, PDF, অ্যাসাইনমেন্ট', lessons.length], ['admin-certs.html', '🏅', 'সার্টিফিকেট']]),
    h('h3', 'sech', 'ইসলামিক লাইব্রেরিতে যোগ করুন'),
    tiles([post('surah', '📖', 'সূরা'), post('ayat', '🕌', 'আয়াত', inside('ayat')), post('dua', '🤲', 'দোয়া', inside('dua')), post('ruqyah', '📝', 'রুকইয়াহ', inside('ruqyah')), post('protection', '🛡️', 'আমল', inside('protection')), post('hijama', '🩺', 'হিজামা', inside('hijama')), post('audio', '🎧', 'অডিও', audios.length), post('masail', '❓', 'মাসআলা', masail.length), post('misc', '🗂️', 'বিবিধ', inside('misc'))]),
    h('h3', 'sech', 'ওয়েবসাইট'),
    tiles([['admin-site.html', '🖼️', 'হোমপেজ'], ['admin-site.html#banner', '🌄', 'ব্যানার ছবি'], ['admin-videos.html', '▶️', 'ভিডিও রিভিউ'], ['admin-settings.html', '⚙️', 'সেটিংস']]),
    h('h3', 'sech', 'সারসংক্ষেপ'),
    h('div', 'panels',
      panel('আসন্ন ক্লাস', ...list(sessions.slice(0, 5).map(s => [s.title, new Date(s.starts_at).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })]), 'কোনো ক্লাস নির্ধারিত নেই।')),
      panel('সাম্প্রতিক নিবন্ধন', ...list(profiles.slice(0, 5).map(p => [p.full_name || 'নাম নেই', p.phone || '']), 'এখনো কেউ নিবন্ধন করেননি।')),
      panel('গত ১৪ দিনের আবেদন', bars),
      panel('অ্যাপয়েন্টমেন্টের অবস্থা', h('div', 'pierow', pie, legend)))
  ].filter(Boolean));
})();

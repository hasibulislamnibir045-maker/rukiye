// Student panel: profile card on top, then simple tabs (overview, courses, routine, certificates, profile).
const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const link = (text, href, c) => { const a = el('a', c || 'btn fill', text); a.href = href; return a; };
const bn = n => (n || 0).toLocaleString('bn-BD');
const safe = u => /^https:\/\//.test(u || '');
const ST = { pending: 'অপেক্ষায়', approved: 'চলমান', rejected: 'বাতিল', completed: 'সম্পন্ন' };
const TABS = [['home', 'ওভারভিউ'], ['courses', 'আমার কোর্স'], ['routine', 'রুটিন'], ['certs', 'সার্টিফিকেট'], ['profile', 'প্রোফাইল']];
let user, me = {}, boss = false, en = [], courses = [], batches = [], lessons = [], links = [], classes = [], certs = [], done = new Set(), events = 0;

const open = e => ['approved', 'completed'].includes(e.status);
const empty = (text, label, href) => { const d = el('div', 'empty'); d.append(el('p', null, text)); if (label) d.append(link(label, href)); return d; };
const head = t => el('h3', 'sh', t);

function courseCard(e) {
  const c = courses.find(x => x.id === e.course_id) || {}, b = batches.find(x => x.id === e.batch_id);
  const ls = lessons.filter(l => l.course_id === e.course_id), n = ls.filter(l => done.has(l.id)).length;
  const card = el('div', 'card'), top = el('div', 'ct');
  top.append(el('h3', null, c.title || 'কোর্স'), el('span', 'st ' + e.status, ST[e.status] || e.status)); card.append(top);
  if (b) card.append(el('small', 'mu', `${b.name}${b.starts_on ? ' · শুরু ' + new Date(b.starts_on).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' }) : ''}`));
  if (open(e)) {
    const bar = el('div', 'bar'), f = el('div'); f.style.width = ls.length ? n / ls.length * 100 + '%' : '0'; bar.append(f);
    const acts = el('div', 'acts'); acts.append(link('ক্লাসে যান', 'learn.html?course=' + e.course_id));
    const L = links.find(x => x.batch_id === e.batch_id);
    if (safe(L?.zoom_url)) { const z = link('Zoom', L.zoom_url, 'btn line'); z.target = '_blank'; z.rel = 'noopener'; acts.append(z); }
    card.append(bar, el('small', 'mu', `অগ্রগতি ${bn(n)} / ${bn(ls.length || c.duration_days || 25)} ক্লাস`), acts);
    if (L?.note) card.append(el('small', 'mu', L.note));
  } else if (e.status === 'pending') card.append(el('p', 'mu', 'পেমেন্ট যাচাই চলছে। অনুমোদন হলে ক্লাস খুলে যাবে।'));
  else { const acts = el('div', 'acts'); acts.append(link('আবার আবেদন করুন', 'courses.html', 'btn line')); card.append(acts); }
  return card;
}
// one card per course; every batch the student joined is listed inside it
const courseGrid = list => {
  const g = el('div', 'cgrid'), ids = [...new Set(list.map(e => e.course_id))];
  ids.forEach(id => {
    const mine = list.filter(e => e.course_id === id).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const main = mine.find(e => e.status === 'approved') || mine.find(e => e.status === 'pending') || mine[0], card = courseCard(main);
    if (mine.length > 1) {
      const hist = el('div', 'bhist'); hist.append(el('small', 'mu', 'আমার ব্যাচ'));
      mine.forEach(e => { const b = batches.find(x => x.id === e.batch_id), r = el('div', 'bl'); r.append(el('span', null, b?.name || 'ব্যাচ'), el('span', 'st ' + e.status, ST[e.status] || e.status)); hist.append(r); });
      card.append(hist);
    }
    g.append(card);
  });
  return g;
};

function classRow(c) {
  const row = el('div', 'cls-row'), info = el('div');
  info.append(el('b', null, c.title), el('small', 'block', new Date(c.starts_at).toLocaleString('bn-BD', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })));
  row.append(info);
  if (safe(c.zoom_url)) { const a = link('যোগ দিন', c.zoom_url); a.target = '_blank'; a.rel = 'noopener'; row.append(a); }
  return row;
}

// month calendar with class days marked; tap a marked day to see its classes
function calendar() {
  const wrap = el('div', 'card dcal'), nav = el('div', 'cal-nav'), title = el('b'), grid = el('div', 'cal'), day = el('div');
  const first = new Date(classes[0]?.starts_at || Date.now()); let month = new Date(first.getFullYear(), first.getMonth(), 1);
  const move = n => { month.setMonth(month.getMonth() + n); day.replaceChildren(); paint(); };
  const arrow = (t, n, label) => { const b = el('button', null, t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = () => move(n); return b; };
  const paint = () => {
    title.textContent = month.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' });
    grid.replaceChildren(...['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'].map(d => el('small', null, d)));
    for (let i = 0; i < month.getDay(); i++) grid.append(el('span'));
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= total; d++) {
      const date = new Date(month.getFullYear(), month.getMonth(), d).toDateString();
      const here = classes.filter(c => new Date(c.starts_at).toDateString() === date);
      const cell = el('span', [date === new Date().toDateString() ? 'today' : '', here.length ? 'has' : ''].join(' ').trim(), bn(d));
      if (here.length) cell.onclick = () => day.replaceChildren(...here.map(classRow));
      grid.append(cell);
    }
  };
  nav.append(arrow('‹', -1, 'আগের মাস'), title, arrow('›', 1, 'পরের মাস')); wrap.append(nav, grid, day); paint();
  return wrap;
}
const upcoming = n => classes.length ? classes.slice(0, n).map(classRow) : [empty('ভর্তি অনুমোদন হলে ও রুটিন দেওয়া হলে এখানে ক্লাসের তারিখ ও Zoom লিংক দেখাবে।')];

const PANES = {
  home(box) {
    const stats = el('div', 'dstats');
    [['courses', 'আমার কোর্স', new Set(en.map(e => e.course_id)).size], ['courses', 'অপেক্ষায়', en.filter(e => e.status === 'pending').length], ['routine', 'আসন্ন ক্লাস', classes.length],
      ['courses', 'সম্পন্ন ক্লাস', done.size], ['certs', 'সার্টিফিকেট', certs.length], ['home', 'আসন্ন ইভেন্ট', events]]
      .forEach(([to, t, n]) => { const a = link('', '#' + to, 'stat'); a.append(el('b', null, bn(n)), el('span', null, t)); stats.append(a); });
    box.append(stats, head('আসন্ন ক্লাস'), ...upcoming(3), head('ক্লাস ক্যালেন্ডার'), calendar());
    box.append(head('আমার কোর্স'), en.length ? courseGrid(en) : empty('আপনি এখনো কোনো কোর্সে আবেদন করেননি।', 'কোর্স দেখুন', 'courses.html'));
    const q = el('div', 'acts'); q.append(link('আমার অ্যাপয়েন্টমেন্ট', 'patient.html', 'btn line'), link('অ্যাপয়েন্টমেন্ট নিন', 'appointment.html', 'btn line'));
    box.append(q);
  },
  courses(box) { box.append(en.length ? courseGrid(en) : empty('আপনি এখনো কোনো কোর্সে আবেদন করেননি।', 'কোর্স দেখুন', 'courses.html')); },
  routine(box) { box.append(calendar(), head('আসন্ন ক্লাস'), ...upcoming(30)); },
  certs(box) {
    if (!certs.length) return box.append(empty('এখনো কোনো সার্টিফিকেট নেই।'));
    const a = el('div', 'acts'); certs.forEach(c => a.append(link('সার্টিফিকেট — ' + c.code, 'cert.html?code=' + c.code))); box.append(a);
  },
  profile(box) {
    const form = (title, fields, label, submit) => {
      const f = el('form', 'card'); f.append(el('h3', null, title));
      fields.forEach(([id, text, value, type]) => { const l = el('label', null, text), i = el('input'); i.id = l.htmlFor = id; i.type = type || 'text'; i.value = value || ''; f.append(l, i); });
      const msg = el('p', 'msg'); msg.setAttribute('role', 'status'); f.append(el('button', null, label), msg);
      f.onsubmit = e => { e.preventDefault(); submit(msg); }; return f;
    };
    box.append(head('আসন্ন ক্লাস'), ...upcoming(5));
    box.append(form('আমার তথ্য', [['p_name', 'নাম', me.full_name], ['p_phone', 'মোবাইল নম্বর', me.phone, 'tel']], 'সেভ করুন', async msg => {
      const row = { full_name: $('p_name').value.trim(), phone: $('p_phone').value.trim() };
      const { data, error } = await sb.from('profiles').update(row).eq('id', user.id).select();
      if (error || !data?.length) return msg.textContent = 'সেভ হয়নি। অফিসে জানান।';
      Object.assign(me, row); header(); msg.textContent = 'সেভ হয়েছে ✓';
    }), form('পাসওয়ার্ড বদলান', [['w1', 'নতুন পাসওয়ার্ড', '', 'password'], ['w2', 'আবার লিখুন', '', 'password']], 'পাসওয়ার্ড বদলান', async msg => {
      const a = $('w1').value;
      if (a.length < 6 || a !== $('w2').value) return msg.textContent = 'দুই ঘরে একই, কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।';
      const { error } = await sb.auth.updateUser({ password: a });
      msg.textContent = error ? error.message : 'পাসওয়ার্ড বদলেছে ✓';
    }));
  }
};

function header() {
  const name = me.full_name || user.email || 'শিক্ষার্থী', info = el('div', 'wi'), acts = el('div', 'wa');
  info.append(el('small', null, 'আসসালামু আলাইকুম'), el('b', null, name), el('span', null, [me.phone, user.email].filter(Boolean).join(' · ')));
  if (boss) acts.append(link('⚙ অ্যাডমিন', 'admin.html', 'chipb gold'));
  const out = el('button', 'chipb', 'লগআউট'); out.type = 'button';
  out.onclick = async () => { await sb.auth.signOut(); location.href = 'index.html'; };
  acts.append(out);
  $('who').replaceChildren(el('span', 'av', name[0].toUpperCase()), info, acts);
}
function draw() {
  const k = PANES[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  $('tabs').replaceChildren(...TABS.map(([t, l]) => link(l, '#' + t, t === k ? 'on' : '')));
  $('tabs').querySelectorAll('a').forEach(a => a.classList.remove('btn', 'fill'));
  $('pane').replaceChildren(); PANES[k]($('pane'));
}

(async () => {
  user = (await sb.auth.getUser()).data.user;
  if (!user) return location.href = 'login.html?next=dashboard.html';
  const rows = async q => (await q).data || [];
  boss = (await sb.rpc('has_role', { r: 'super_admin' })).data === true;
  me = (await sb.from('profiles').select('full_name,phone').eq('id', user.id).maybeSingle()).data || {};
  en = await rows(sb.from('enrollments').select('*').eq('user_id', user.id));
  const approved = en.filter(open).map(e => e.batch_id).filter(Boolean);
  [courses, batches, lessons] = await Promise.all([rows(sb.from('courses').select('*')), rows(sb.from('batches').select('*')), rows(sb.from('lessons').select('id,course_id'))]);
  done = new Set((await rows(sb.from('lesson_progress').select('lesson_id').eq('user_id', user.id))).map(x => x.lesson_id));
  events = (await sb.from('events').select('id', { count: 'exact', head: true }).eq('is_active', true).gte('starts_at', new Date().toISOString())).count || 0;
  if (en.length) certs = await rows(sb.from('certificates').select('code,issued_on').in('enrollment_id', en.map(e => e.id)));
  if (approved.length) {
    links = await rows(sb.from('batch_links').select('*').in('batch_id', approved));
    classes = await rows(sb.from('class_sessions').select('*').in('batch_id', approved).neq('status', 'cancelled').gte('starts_at', new Date(Date.now() - 3 * 36e5).toISOString()).order('starts_at').limit(30));
  }
  header(); draw(); addEventListener('hashchange', draw);
})();

// One course for an enrolled student: videos, PDFs, assignments, calendar, Zoom and group links.
(() => {
const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const bn = n => (n || 0).toLocaleString('bn-BD');
const safe = u => /^https:\/\//.test(u || '');
const cid = new URLSearchParams(location.search).get('course');
const TABS = [['class', '🎬 ভিডিও'], ['pdf', '📄 PDF'], ['assign', '📝 অ্যাসাইনমেন্ট'], ['routine', '🗓️ ক্যালেন্ডার']];
const rows = async q => (await q).data || [];
let user, course, lessons = [], media = [], done = new Set(), subs = [], D, batch, cur, opened = '';

const videos = l => media.filter(m => m.lesson_id === l.id && m.kind === 'video' && safe(m.url));
const docs = l => media.filter(m => m.lesson_id === l.id && m.kind !== 'video' && safe(m.url));
const drive = u => /drive\.google\.com/.test(u) && (u.match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/) || []).slice(1).find(Boolean);
const preview = u => drive(u) ? `https://drive.google.com/file/d/${drive(u)}/preview` : /\.pdf(\?|#|$)/i.test(u) ? 'https://docs.google.com/gview?embedded=1&url=' + encodeURIComponent(u) : '';
const out = (text, url) => { const a = el('a', 'sbtn', text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
const button = (text, fn, c) => { const b = el('button', c, text); b.type = 'button'; b.onclick = fn; return b; };
const empty = t => el('div', 'empty', t);
const tab = () => TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'class';

// the video / pdf itself; a preview frame where the host allows it
function frame(m) {
  const n = mediaNode(m), f = n.querySelector('iframe,audio');
  return f || n;
}

async function toggleDone(l) {
  const has = done.has(l.id), t = sb.from('lesson_progress');
  const { error } = has ? await t.delete().eq('user_id', user.id).eq('lesson_id', l.id) : await t.insert({ lesson_id: l.id });
  if (error) return alert('সেভ হয়নি: ' + error.message);
  has ? done.delete(l.id) : done.add(l.id); draw();
}

function classPane(box) {
  if (!lessons.length) return box.append(empty('এখনো ক্লাস যোগ হয়নি।'));
  const l = lessons.find(x => x.id === cur), V = videos(l), player = el('div', 'player');
  if (V.length) player.append(frame(V[0])); else player.textContent = 'এই ক্লাসের ভিডিও এখনো দেওয়া হয়নি';
  const line = el('div', 'curline');
  line.append(el('b', null, `ক্লাস ${bn(l.day_no)}: ${l.title}`), button(done.has(l.id) ? '✓ সম্পন্ন' : 'সম্পন্ন করুন', () => toggleDone(l), 'sbtn'));
  box.append(player, line);
  V.slice(1).forEach(v => { const w = el('div', 'player'); w.style.marginBottom = '8px'; w.append(frame(v)); box.append(w); });
  if (l.description) box.append(el('p', 'ldesc', l.description));
  if (l.notes) box.append(el('p', 'ldesc fb', 'গুরুত্বপূর্ণ: ' + l.notes));
  box.append(el('h3', 'sh', `সব ক্লাস (${bn(lessons.length)})`));
  lessons.forEach(x => {
    const r = el('div', 'lrow' + (x.id === cur ? ' on' : '')), b = el('div', 'lb');
    const go = () => { cur = x.id; draw(); $('pane').scrollIntoView({ behavior: 'smooth' }); };
    b.append(button('▶ ভিডিও', go));
    if (docs(x).length) b.append(button('📄 PDF', () => { opened = docs(x)[0].id; location.hash = 'pdf'; }));
    r.append(el('span', 'no', done.has(x.id) ? '✓' : bn(x.day_no)), el('span', 'lt', x.title), b);
    box.append(r);
  });
}

function pdfPane(box) {
  const list = lessons.flatMap(l => docs(l).map(m => [l, m]));
  if (!list.length) return box.append(empty('এখনো কোনো PDF বা ফাইল দেওয়া হয়নি।'));
  const NAME = { pdf: 'PDF নোট', audio: 'অডিও', image: 'ছবি', file: 'ফাইল', link: 'লিংক' };
  list.forEach(([l, m]) => {
    const r = el('div', 'pdfrow'), top = el('div', 'top1'), name = el('span', null, m.title || `${NAME[m.kind] || 'ফাইল'} — ক্লাস ${bn(l.day_no)}`);
    name.append(el('small', null, l.title)); top.append(name);
    const src = m.kind === 'image' ? m.url : m.kind === 'audio' ? m.url : preview(m.url);
    if (src) top.append(button(opened === m.id ? '✕ বন্ধ' : '👁 দেখুন', () => { opened = opened === m.id ? '' : m.id; draw(); }));
    top.append(out(m.kind === 'link' ? '🔗 খুলুন' : '⬇ ডাউনলোড', drive(m.url) ? 'https://drive.google.com/uc?export=download&id=' + drive(m.url) : m.url));
    r.append(top);
    if (opened === m.id && src) {
      if (m.kind === 'image' || m.kind === 'audio') r.append(frame(m).cloneNode(true));
      else { const f = el('iframe'); f.src = src; f.title = name.textContent; r.append(f); }
    }
    box.append(r);
  });
}

function assignPane(box) {
  if (!D.assigns.length) return box.append(empty('এখনো কোনো অ্যাসাইনমেন্ট দেওয়া হয়নি।'));
  [...D.assigns].reverse().forEach(a => {
    const s = subs.find(x => x.assignment_id === a.id), c = el('div', 'asg');
    c.append(el('h3', null, a.title));
    if (a.due_on) c.append(el('small', 'mu', 'জমার শেষ তারিখ: ' + new Date(a.due_on + 'T00:00').toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' })));
    c.append(el('span', 'st ' + (s ? s.status === 'checked' ? 'completed' : 'approved' : ''), s ? s.status === 'checked' ? 'দেখা হয়েছে' : 'জমা দেওয়া হয়েছে' : 'বাকি'));
    if (a.details) c.append(el('p', null, a.details));
    if (safe(a.file_url)) c.append(out('📄 প্রশ্ন / ফাইল খুলুন', a.file_url));
    if (s?.feedback) c.append(el('p', 'fb', 'শিক্ষকের মন্তব্য: ' + s.feedback));
    if (s?.status === 'checked') {
      if (s.answer) c.append(el('p', null, 'আমার উত্তর: ' + s.answer));
      if (safe(s.link)) c.append(out('আমার ফাইল', s.link));
    } else {
      const f = el('form'), text = el('textarea'), link = el('input'), msg = el('p', 'msg');
      text.rows = 3; text.placeholder = 'আপনার উত্তর লিখুন'; text.value = s?.answer || '';
      link.type = 'url'; link.placeholder = 'ছবি / ফাইলের লিংক (Google Drive), ঐচ্ছিক'; link.value = s?.link || '';
      f.append(text, link, el('button', null, s ? 'আবার জমা দিন' : 'জমা দিন'), msg);
      f.onsubmit = async e => {
        e.preventDefault();
        const row = { assignment_id: a.id, user_id: user.id, answer: text.value.trim(), link: link.value.trim() || null };
        if (!row.answer && !row.link) return msg.textContent = 'উত্তর লিখুন অথবা লিংক দিন।';
        if (row.link && !safe(row.link)) return msg.textContent = 'লিংক https:// দিয়ে শুরু হতে হবে।';
        const { data, error } = await sb.from('assignment_submissions').upsert(row, { onConflict: 'assignment_id,user_id' }).select().single();
        if (error) return msg.textContent = 'জমা হয়নি: ' + error.message;
        subs = [...subs.filter(x => x.assignment_id !== a.id), data]; draw();
      };
      c.append(f);
    }
    box.append(c);
  });
}

const PANES = { class: classPane, pdf: pdfPane, assign: assignPane, routine: box => box.append(Study.calendar(D.events, D.groups)) };

function draw() {
  const n = lessons.filter(l => done.has(l.id)).length;
  const hero = el('div', 'chero'), bar = el('div', 'bar'), fill = el('div');
  fill.style.width = lessons.length ? n / lessons.length * 100 + '%' : '0'; bar.append(fill);
  hero.append(el('small', null, batch?.name || 'আমার কোর্স'), el('h1', null, course?.title || 'কোর্স'), bar, el('small', null, `সম্পন্ন ${bn(n)} / ${bn(lessons.length)} ক্লাস`));
  const acts = el('div', 'sbtns'), next = D.events.find(e => e.kind === 'class' && !e.cancelled && new Date(e.at) > Date.now() - 3 * 36e5);
  const zoom = next?.zoom || D.batchLinks.find(x => x.batch_id === batch?.id)?.zoom_url;
  if (safe(zoom)) { const z = out('🎥 Zoom ক্লাসে যোগ দিন', zoom); z.classList.add('zoom'); acts.append(z); }
  acts.append(...Study.groupButtons(D.groups, cid));
  const tabs = el('nav', 'tabs');
  TABS.forEach(([k, t]) => { const a = el('a', k === tab() ? 'on' : '', t); a.href = '#' + k; tabs.append(a); });
  const pane = el('div'); pane.id = 'pane';
  $('main').replaceChildren(hero, acts);
  if (next) $('main').append(Study.card({ ...next, zoom: '' }, []));
  $('main').append(tabs, pane);
  PANES[tab()](pane);
}

(async () => {
  user = (await sb.auth.getUser()).data.user;
  if (!user) return location.href = 'login.html?next=' + encodeURIComponent('learn.html?course=' + cid);
  const [c, L, en] = await Promise.all([
    sb.from('courses').select('*').eq('id', cid).maybeSingle(),
    rows(sb.from('lessons').select('*').eq('course_id', cid).order('day_no')),
    rows(sb.from('enrollments').select('*').eq('user_id', user.id).eq('course_id', cid))]);
  course = c.data; lessons = L;
  const mine = en.filter(e => ['approved', 'completed'].includes(e.status));
  if (!course || (!mine.length && !lessons.length)) return $('main').replaceChildren(empty('এই কোর্সে প্রবেশের অনুমতি নেই। ভর্তি অনুমোদন হলে এখানে সব ক্লাস দেখা যাবে।'));
  const batchIds = mine.map(e => e.batch_id).filter(Boolean);
  const [M, P, B, data] = await Promise.all([
    lessons.length ? rows(sb.from('media_links').select('*').in('lesson_id', lessons.map(l => l.id)).order('sort')) : [],
    rows(sb.from('lesson_progress').select('lesson_id').eq('user_id', user.id)),
    batchIds.length ? rows(sb.from('batches').select('*').in('id', batchIds)) : [],
    Study.load(batchIds, [cid], Object.fromEntries(batchIds.map(b => [b, cid])))]);
  media = M; done = new Set(P.map(x => x.lesson_id)); D = data;
  batch = B.sort((a, b) => (b.starts_on || '').localeCompare(a.starts_on || ''))[0];
  if (D.assigns.length) subs = await rows(sb.from('assignment_submissions').select('*').eq('user_id', user.id).in('assignment_id', D.assigns.map(a => a.id)));
  cur = (lessons.find(l => !done.has(l.id)) || lessons[0])?.id;
  draw(); addEventListener('hashchange', draw);
})();
})();

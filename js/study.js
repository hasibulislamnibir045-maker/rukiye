// Shared by the student panel and the course page: class calendar, event cards, course group links.
window.Study = (() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const bn = n => (n || 0).toLocaleString('bn-BD');
  const safe = u => /^https:\/\//.test(u || '');
  const key = d => new Date(d).toLocaleDateString('en-CA');
  const out = (text, url, c) => { const a = el('a', c, text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const GROUPS = { whatsapp: '💬 WhatsApp গ্রুপ', messenger: '✉️ Messenger গ্রুপ', telegram: '✈️ Telegram গ্রুপ', facebook: '👥 Facebook গ্রুপ', other: '🔗 অন্য লিংক' };
  const groupButtons = (links, courseId) => links.filter(l => l.course_id === courseId && safe(l.url)).map(l => out(GROUPS[l.kind] || GROUPS.other, l.url, 'sbtn ' + l.kind));
  const rows = async q => (await q).data || [];

  // classes of the joined batches + assignment dates of the joined courses, as one event list
  async function load(batchIds, courseIds, courses) {
    const [sessions, batchLinks, groups, assigns] = await Promise.all([
      batchIds.length ? rows(sb.from('class_sessions').select('*').in('batch_id', batchIds).order('starts_at').limit(300)) : [],
      batchIds.length ? rows(sb.from('batch_links').select('*').in('batch_id', batchIds)) : [],
      courseIds.length ? rows(sb.from('course_links').select('*').in('course_id', courseIds)) : [],
      courseIds.length ? rows(sb.from('assignments').select('*').in('course_id', courseIds).order('due_on')) : []]);
    const events = sessions.map(s => ({ kind: 'class', date: key(s.starts_at), at: s.starts_at, title: s.title, cancelled: s.status === 'cancelled',
      time: new Date(s.starts_at).toLocaleTimeString('bn-BD', { hour: 'numeric', minute: '2-digit' }),
      zoom: safe(s.zoom_url) ? s.zoom_url : batchLinks.find(x => x.batch_id === s.batch_id)?.zoom_url, courseId: courses?.[s.batch_id] }));
    assigns.filter(a => a.due_on).forEach(a => events.push({ kind: 'assign', date: a.due_on, at: a.due_on + 'T23:59', title: 'অ্যাসাইনমেন্ট জমা: ' + a.title, time: '', courseId: a.course_id, href: 'learn.html?course=' + a.course_id + '#assign' }));
    events.sort((a, b) => new Date(a.at) - new Date(b.at));
    return { events, batchLinks, groups, assigns };
  }

  function card(ev, groups) {
    const c = el('div', 'ev ' + ev.kind + (ev.cancelled ? ' x' : '')), d = el('div', 'ev-d'), body = el('div', 'ev-b');
    const date = new Date(ev.date + 'T00:00');
    d.append(el('b', null, date.toLocaleDateString('bn-BD', { day: 'numeric' })), el('small', null, date.toLocaleDateString('bn-BD', { month: 'short' })));
    body.append(el('b', null, ev.title), el('small', null, [date.toLocaleDateString('bn-BD', { weekday: 'long' }), ev.time, ev.cancelled ? 'বাতিল' : ''].filter(Boolean).join(' · ')));
    const acts = el('div', 'ev-a');
    if (!ev.cancelled && ev.date >= key(Date.now())) {
      if (safe(ev.zoom)) acts.append(out('🎥 Zoom-এ যোগ দিন', ev.zoom, 'sbtn zoom'));
      if (ev.kind === 'class') acts.append(...groupButtons(groups || [], ev.courseId));
    }
    if (ev.href) { const a = el('a', 'sbtn', 'অ্যাসাইনমেন্ট দেখুন'); a.href = ev.href; acts.append(a); }
    if (acts.children.length) body.append(acts);
    c.append(d, body); return c;
  }

  // month view (week starts Saturday) with coloured dots, then today / upcoming / past lists
  function calendar(events, groups) {
    const wrap = el('div', 'scal'), box = el('div', 'mcal'), lists = el('div'), today = key(Date.now());
    const next = events.find(e => e.date >= today);
    let month = new Date((next?.date || today) + 'T00:00'); month.setDate(1); let picked = '';
    const btn = (t, label, fn, c) => { const b = el('button', c, t); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
    const group = (title, list) => { if (list.length) lists.append(el('h3', 'sh', title), ...list.map(e => card(e, groups))); };
    function paint() {
      const head = el('div', 'mc-h'), grid = el('div', 'mc-g'), legend = el('div', 'mc-leg');
      const move = n => () => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); picked = ''; paint(); };
      head.append(btn('‹', 'আগের মাস', move(-1)), el('b', null, month.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' })), btn('›', 'পরের মাস', move(1)));
      ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'].forEach(d => grid.append(el('i', null, d)));
      for (let i = 0; i < (month.getDay() + 1) % 7; i++) grid.append(el('span'));
      const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= total; n++) {
        const k = key(new Date(month.getFullYear(), month.getMonth(), n)), has = events.filter(e => e.date === k && !e.cancelled);
        const b = btn(bn(n), null, () => { picked = picked === k ? '' : k; paint(); }, ['d', has.length ? 'has' : '', k === today ? 'td' : '', k === picked ? 'sel' : ''].join(' '));
        if (has.length) { const u = el('u'); [...new Set(has.map(e => e.kind))].forEach(kind => u.append(el('em', kind))); b.append(u); }
        grid.append(b);
      }
      [['class', 'ক্লাস'], ['assign', 'অ্যাসাইনমেন্ট']].forEach(([k, t]) => { const s = el('span'); s.append(el('em', k), t); legend.append(s); });
      box.replaceChildren(head, grid, legend); lists.replaceChildren();
      if (picked) {
        const day = events.filter(e => e.date === picked);
        group(new Date(picked + 'T00:00').toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' }) + '-এর রুটিন', day);
        if (!day.length) lists.append(el('div', 'empty', 'এই দিনে কিছু নেই।'));
      } else {
        group('আজ', events.filter(e => e.date === today));
        group('আসন্ন ক্লাস', events.filter(e => e.date > today).slice(0, 15));
        group('আগের ক্লাস', events.filter(e => e.date < today && e.kind === 'class').reverse().slice(0, 10));
        if (!events.length) lists.append(el('div', 'empty', 'রুটিন দেওয়া হলে এখানে ক্লাসের তারিখ ও Zoom লিংক দেখাবে।'));
      }
    }
    paint(); wrap.append(box, lists); return wrap;
  }
  return { load, card, calendar, groupButtons, GROUPS, key };
})();

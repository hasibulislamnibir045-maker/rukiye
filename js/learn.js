const $ = id => document.getElementById(id);
const cid = new URLSearchParams(location.search).get('course');
let lessons = [], done = new Set(), cur = 0, user;
(async () => {
  user = (await sb.auth.getUser()).data.user;
  if (!user) return location.href = 'login.html?next=dashboard.html';
  const { data: c } = await sb.from('courses').select('title').eq('id', cid).maybeSingle();
  const { data: L } = await sb.from('lessons').select('*').eq('course_id', cid).order('day_no');
  if (!L?.length) return $('main').textContent = 'এই কোর্সের ক্লাস দেখার অনুমতি নেই, অথবা এখনো ক্লাস যোগ হয়নি।';
  lessons = L; $('ct').textContent = c?.title || ''; $('ct2').textContent = c?.title || 'ক্লাস';
  const { data: p } = await sb.from('lesson_progress').select('lesson_id').eq('user_id', user.id).in('lesson_id', L.map(x => x.id));
  done = new Set((p || []).map(x => x.lesson_id));
  cur = Math.max(0, lessons.findIndex(l => !done.has(l.id))); render();
})();
function render() {
  $('bar').style.width = done.size / lessons.length * 100 + '%'; $('bt').textContent = `সম্পন্ন ${done.size} / ${lessons.length}`;
  $('days').innerHTML = '';
  lessons.forEach((l, i) => {
    const b = document.createElement('button'); b.className = 'day' + (i === cur ? ' on' : '') + (done.has(l.id) ? ' ok' : '');
    b.textContent = 'Day ' + String(l.day_no).padStart(2, '0') + (done.has(l.id) ? ' ✓' : ''); b.onclick = () => { cur = i; render(); }; $('days').append(b);
  });
  showLesson();
}
async function showLesson() {
  const l = lessons[cur];
  $('lt').textContent = `Day ${String(l.day_no).padStart(2, '0')} / ${lessons.length} — ${l.title}`;
  $('ld').textContent = l.description || ''; $('ln').textContent = l.notes ? 'গুরুত্বপূর্ণ: ' + l.notes : '';
  const box = $('lm'); box.innerHTML = '';
  const { data: M } = await sb.from('media_links').select('*').eq('lesson_id', l.id).order('sort');
  if (lessons[cur] !== l) return; (M || []).forEach(m => box.append(mediaNode(m)));
  const b = $('done'); b.textContent = done.has(l.id) ? 'সম্পন্ন ✓ (বাতিল করুন)' : 'সম্পন্ন করুন';
  b.onclick = async () => {
    if (done.has(l.id)) { await sb.from('lesson_progress').delete().eq('user_id', user.id).eq('lesson_id', l.id); done.delete(l.id); }
    else { await sb.from('lesson_progress').insert({ lesson_id: l.id }); done.add(l.id); }
    render();
  };
}

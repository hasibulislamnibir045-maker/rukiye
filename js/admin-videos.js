const $ = id => document.getElementById(id), say = t => $('msg').textContent = t || '';
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };

async function ok(p) { const { error } = await p; if (error) { say('হয়নি (অনুমতি আছে?): ' + error.message); return false; } say(''); return true; }

$('vf').onsubmit = async e => {
  e.preventDefault();
  const u = $('vu').value.trim();
  if (!/^https:\/\//.test(u)) return say('লিংক https:// দিয়ে শুরু হতে হবে');
  if (await ok(sb.from('review_videos').insert({
    kind: $('vk').value, title: $('vt').value.trim(), person_name: $('vn').value.trim() || null,
    designation: $('vd').value.trim() || null, quote: $('vq').value.trim() || null,
    video_url: u, thumb_url: $('vth').value.trim() || null,
    sort_order: +$('vo').value || 100
  }))) { e.target.reset(); load(); }
};

async function load() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return location.href = 'login.html?next=admin-videos.html';
  const { data: rows } = await sb.from('review_videos').select('*').order('kind').order('sort_order');
  const box = $('list'); box.innerHTML = '';
  if (!rows?.length) return box.append(el('p', 'এখনো কোনো ভিডিও যোগ করা হয়নি।'));
  rows.forEach(v => {
    const r = el('div', 'row');
    r.append(el('b', (v.kind === 'strip' ? '［স্ট্রিপ］ ' : '［শিক্ষার্থী］ ') + (v.title || '')));
    r.append(el('span', v.video_url.slice(0, 50)));
    const t = el('button', v.is_active ? 'লুকান' : 'দেখান', 'btn-s'); t.style.margin = '2px';
    t.onclick = async () => { if (await ok(sb.from('review_videos').update({ is_active: !v.is_active }).eq('id', v.id))) load(); };
    const d = el('button', 'মুছুন', 'btn-s'); d.style.margin = '2px';
    d.onclick = async () => { if (confirm('এই ভিডিও মুছে ফেলবেন?') && await ok(sb.from('review_videos').delete().eq('id', v.id))) load(); };
    r.append(t, d); box.append(r);
  });
}
load();

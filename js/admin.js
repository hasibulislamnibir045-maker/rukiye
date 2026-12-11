const $ = id => document.getElementById(id);
let rows = [];
const say = t => $('msg').textContent = t;

async function toWebp(file, max = 1600) {
  const img = await createImageBitmap(file);
  const r = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/webp', 0.8));
}

const GROUPS = [
  ['কোর্সের পেমেন্ট নম্বর', k => k.startsWith('pay_')],
  ['২৫ দিনের কোর্স', k => k.startsWith('course25')],
  ['হিরো ও ব্র্যান্ড', k => /^(site_name|logo_url|hero_|cta_|color_|announcement)/.test(k)],
  ['রাকি ও পরিচিতি', k => /^(intro_|instructor_)/.test(k)],
  ['যোগাযোগ ও সোশ্যাল', k => /^(phone|whatsapp|email|address|map_url|facebook|youtube|telegram|footer)/.test(k)],
  ['অর্জন', k => k.startsWith('stat')],
  ['সার্টিফিকেট', k => k.startsWith('cert_')],
  ['অন্যান্য', () => true]
];
// fields the site understands that may not have a database row yet
const EXTRA = [
  { key: 'hero_about', label: 'হিরো: আমাদের সম্পর্কে বিস্তারিত (৩–৪ লাইন)', kind: 'longtext' },
  { key: 'pay_bkash', label: 'bKash নম্বর (শিক্ষার্থী এখানে টাকা পাঠাবে)', kind: 'text' },
  { key: 'pay_nagad', label: 'Nagad নম্বর', kind: 'text' },
  { key: 'pay_note', label: 'পেমেন্টের নির্দেশনা', kind: 'longtext' },
  { key: 'cert_signer_name', label: 'সার্টিফিকেট: স্বাক্ষরকারীর নাম', kind: 'text' },
  { key: 'cert_signer_title', label: 'সার্টিফিকেট: পদবি', kind: 'text' },
  { key: 'cert_signature', label: 'সার্টিফিকেট: স্বাক্ষরের ছবি', kind: 'image' },{ key: 'course25_video', label: '২৫ দিনের কোর্স: ভিডিও লিংক (Facebook / YouTube / Drive)', kind: 'text' }];

function render() {
  const root = $('fields');
  const open = [...root.querySelectorAll('details[open] summary')].map(x => x.textContent);
  root.innerHTML = '';
  const boxes = GROUPS.map(([name]) => {
    const d = document.createElement('details'); d.className = 'card group';
    const t = document.createElement('summary'); t.textContent = name; d.append(t); return d;
  });
  boxes.forEach((d, i) => { d.open = open.length ? open.includes(GROUPS[i][0]) : i === 0; });
  rows.forEach(r => { if (r.key === 'campaign_video_desc') r.kind = 'longtext'; }); // room for a full description
  rows.filter(r => r.key !== 'course25_image').forEach(r => { // the course shows a video now
    const box = boxes[GROUPS.findIndex(([, match]) => match(r.key))];
    const l = document.createElement('label'); l.textContent = r.label; box.append(l);
    if (r.kind === 'image') {
      const wrap = document.createElement('div');
      if (r.value) { const i = document.createElement('img'); i.src = r.value; i.className = 'thumb'; wrap.append(i); }
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
      f.onchange = async () => {
        if (!f.files[0]) return; say('ছবি আপলোড হচ্ছে...');
        const path = `${r.key}-${Date.now()}.webp`;
        const { error } = await sb.storage.from('site-images').upload(path, await toWebp(f.files[0]), { contentType: 'image/webp' });
        if (error) return say('আপলোড হয়নি: ' + error.message);
        r.value = sb.storage.from('site-images').getPublicUrl(path).data.publicUrl;
        render(); say('ছবি যুক্ত হয়েছে। এবার "সংরক্ষণ করুন" চাপুন।');
      };
      wrap.append(f);
      if (r.value) { const x = document.createElement('button'); x.type = 'button'; x.textContent = 'সরান'; x.onclick = () => { r.value = ''; render(); }; wrap.append(x); }
      box.append(wrap);
    } else {
      const el = document.createElement(r.kind === 'longtext' ? 'textarea' : 'input');
      if (r.kind === 'longtext') el.rows = 4; else el.type = 'text';
      el.value = r.value || ''; el.oninput = () => r.value = el.value; box.append(el);
    }
  });
  root.append(...boxes.filter(d => d.children.length > 1));
}

async function start() {
  const { data: { user } } = await sb.auth.getUser();
  $('login').hidden = !!user; $('editor').hidden = !user;
  if (!user) return;
  const { data } = await sb.from('site_settings').select('*');
  rows = data || [];
  EXTRA.forEach(x => { if (!rows.some(r => r.key === x.key)) rows.push({ ...x, value: '' }); });
  render();
}

$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $('em').value, password: $('pw').value });
  error ? say('লগইন হয়নি: ' + error.message) : (say(''), start());
};

$('save').onclick = async () => {
  const res = await Promise.all(rows.map(r => sb.from('site_settings').upsert({ key: r.key, value: r.value, label: r.label, kind: r.kind }, { onConflict: 'key' }).select()));
  const bad = res.find(x => x.error || !x.data?.length);
  say(bad ? 'সংরক্ষণ হয়নি (Content Manager অনুমতি আছে?): ' + (bad.error?.message || '') : 'সংরক্ষণ হয়েছে ✓');
};

start();

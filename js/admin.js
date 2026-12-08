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

function render() {
  const box = $('fields'); box.innerHTML = '';
  rows.forEach(r => {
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
}

async function start() {
  const { data: { user } } = await sb.auth.getUser();
  $('login').hidden = !!user; $('editor').hidden = !user;
  if (!user) return;
  const { data } = await sb.from('site_settings').select('*');
  rows = data || []; render();
}

$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $('em').value, password: $('pw').value });
  error ? say('লগইন হয়নি: ' + error.message) : (say(''), start());
};

$('save').onclick = async () => {
  const res = await Promise.all(rows.map(r => sb.from('site_settings').update({ value: r.value }).eq('key', r.key).select()));
  const bad = res.find(x => x.error || !x.data?.length);
  say(bad ? 'সংরক্ষণ হয়নি (Content Manager অনুমতি আছে?): ' + (bad.error?.message || '') : 'সংরক্ষণ হয়েছে ✓');
};

start();

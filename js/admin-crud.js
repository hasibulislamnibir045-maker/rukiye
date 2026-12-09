// Shared add / edit / hide / delete form for admin pages
const $ = id => document.getElementById(id);
const say = t => { $('msg').textContent = t || ''; };
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };

// .select() so that an RLS-blocked write (0 rows, no error) is reported too
async function run(query) {
  const { data, error } = await query.select();
  if (error || !data?.length) { say('হয়নি (Content Manager অনুমতি আছে?)' + (error ? ': ' + error.message : '')); return false; }
  say('সংরক্ষণ হয়েছে ✓'); return true;
}

/* cfg: {table, fields:[{k,label,type,options,required,url}], flag, title(row), extra(row), filter, order, onInput} */
async function crud(cfg) {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return location.href = 'login.html?next=' + location.pathname.split('/').pop();
  const form = $('f'); let editing = null;
  form.innerHTML = '';
  const inputs = {};
  cfg.fields.forEach(f => {
    const label = el('label', f.label);
    const i = document.createElement(f.type === 'longtext' ? 'textarea' : f.type === 'select' ? 'select' : 'input');
    if (f.type === 'longtext') i.rows = 3;
    else if (f.type === 'number' || f.type === 'date' || f.type === 'datetime-local') i.type = f.type;
    (f.options || []).forEach(([v, t]) => { const o = el('option', t); o.value = v; i.append(o); });
    if (f.required) i.required = true;
    i.id = 'in-' + f.k; label.htmlFor = i.id; inputs[f.k] = i; form.append(label, i);
    if (f.upload) form.append(uploader(f, i));
  });
  const preview = el('div'), save = el('button', 'যোগ করুন'), cancel = el('button', 'বাতিল');
  cancel.type = 'button'; cancel.hidden = true; cancel.style.marginLeft = '8px';
  form.append(preview, save, cancel);
  form.closest('.card').hidden = !!cfg.noAdd;

  const reset = () => { form.closest('.card').hidden = !!cfg.noAdd; editing = null; form.reset(); preview.innerHTML = ''; save.textContent = 'যোগ করুন'; cancel.hidden = true; $('ft').textContent = 'নতুন যোগ করুন'; };
  const refreshPreview = () => cfg.onInput?.(inputs, preview);
  form.oninput = refreshPreview;
  cancel.onclick = reset;
  reset();

  form.onsubmit = async e => {
    e.preventDefault();
    const row = {};
    for (const f of cfg.fields) {
      const v = inputs[f.k].value.trim();
      if (f.href && v && !/^(https:\/\/|[\w-]+\.html([?#][\w=&%.-]*)?|#[\w-]+)$/.test(v)) return say(f.label + ': যেমন courses.html অথবা https://... অথবা #contact');
      if (f.url && v && !/^https:\/\//.test(v)) return say(f.label + ': লিংক https:// দিয়ে শুরু হতে হবে');
      if (f.type === 'datetime-local') row[f.k] = v ? new Date(v).toISOString() : null;
      else if (f.type === 'number') row[f.k] = v === '' ? (f.default ?? null) : +v;
      else row[f.k] = v || null;
    }
    cfg.prepare?.(row, !!editing);
    save.disabled = true;
    const done = await run(editing ? sb.from(cfg.table).update(row).eq('id', editing) : sb.from(cfg.table).insert({ ...row, ...cfg.defaults }));
    save.disabled = false;
    if (done) { reset(); load(); }
  };

  async function load() {
    let q = sb.from(cfg.table).select('*');
    const { data: rows, error } = await q.order(cfg.order || 'sort_order', { ascending: !cfg.newestFirst });
    const box = $('list'); box.innerHTML = '';
    if (error) return say('তালিকা আনা যায়নি: ' + error.message);
    const shown = cfg.keep ? rows.filter(cfg.keep) : rows;
    if (!shown.length) return box.append(el('p', 'এখনো কিছু যোগ করা হয়নি।'));
    shown.forEach(r => {
      const line = el('div', null, 'row');
      const info = el('div'); info.style.cssText = 'flex:1;min-width:200px;overflow-wrap:anywhere';
      info.append(el('b', cfg.title(r)));
      if (cfg.extra) info.append(el('div', cfg.extra(r)));
      if (cfg.flag && !r[cfg.flag]) info.append(el('small', '(ওয়েবসাইটে লুকানো)', 'err'));
      const edit = el('button', 'সম্পাদনা'), flag = el('button', r[cfg.flag] ? 'লুকান' : 'দেখান'), del = el('button', 'মুছুন');
      edit.onclick = () => {
        reset(); editing = r.id; form.closest('.card').hidden = false;
        cfg.fields.forEach(f => {
          let v = r[f.k] ?? '';
          if (f.type === 'datetime-local' && v) { const d = new Date(v); v = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
          inputs[f.k].value = v;
        });
        save.textContent = 'আপডেট করুন'; cancel.hidden = false; $('ft').textContent = 'সম্পাদনা করুন';
        refreshPreview(); form.scrollIntoView({ behavior: 'smooth' });
      };
      flag.onclick = async () => { if (await run(sb.from(cfg.table).update({ [cfg.flag]: !r[cfg.flag] }).eq('id', r.id))) load(); };
      del.onclick = async () => { if (confirm('স্থায়ীভাবে মুছে ফেলবেন?') && await run(sb.from(cfg.table).delete().eq('id', r.id))) { reset(); load(); } };
      line.append(info, edit);
      if (cfg.flag) line.append(flag);
      if (!cfg.noDelete) line.append(del);
      box.append(line);
    });
  }
  load();
}

// File picker that uploads to the public site-images bucket and puts the link in the field
function uploader(field, target) {
  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = field.upload; pick.setAttribute('aria-label', field.label + ' আপলোড');
  pick.onchange = async () => {
    const file = pick.files[0]; if (!file) return;
    if (file.size > 20 * 1024 * 1024) return say('ফাইল ২০ MB-এর বেশি। ছোট ফাইল দিন বা লিংক ব্যবহার করুন।');
    say('আপলোড হচ্ছে...');
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `content/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from('site-images').upload(path, file, { contentType: file.type });
    if (error) return say('আপলোড হয়নি: ' + error.message);
    target.value = sb.storage.from('site-images').getPublicUrl(path).data.publicUrl;
    pick.value = ''; say('আপলোড হয়েছে ✓ এবার সংরক্ষণ করুন।');
  };
  return pick;
}

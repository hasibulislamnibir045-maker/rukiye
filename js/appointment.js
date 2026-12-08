$('s').value = new URLSearchParams(location.search).get('service') || '';
$('d').min = new Date().toLocaleDateString('en-CA');
$('f').onsubmit = async e => {
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.disabled = true; $('msg').textContent = 'পাঠানো হচ্ছে...';
  const { data: { user } } = await sb.auth.getUser();
  const v = id => $(id).value.trim() || null;
  // no .select(): visitors may insert but not read appointments
  const { error } = await sb.from('appointments').insert({ user_id: user?.id || null, full_name: v('n'), phone: v('p'), email: v('m'),
    service_title: v('s'), preferred_date: v('d'), preferred_time: v('t'), notes: v('o') });
  btn.disabled = false;
  if (error) { $('msg').textContent = 'পাঠানো যায়নি। আবার চেষ্টা করুন অথবা ফোন করুন।'; return; }
  e.target.reset(); $('msg').textContent = 'আবেদন জমা হয়েছে ✓ আমরা শিগগিরই যোগাযোগ করব ইনশাআল্লাহ।';
};

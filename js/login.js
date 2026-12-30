const $ = id => document.getElementById(id), say = t => $('msg').textContent = t;
const n = new URLSearchParams(location.search).get('next');
const next = /^[a-z-]+\.html$/.test(n || '') ? n : 'courses.html';
// plain Bangla reasons instead of the raw English error
const why = m => /invalid login/i.test(m) ? 'ইমেইল বা পাসওয়ার্ড মেলেনি। অ্যাকাউন্ট না থাকলে "নতুন অ্যাকাউন্ট" খুলুন, আর পাসওয়ার্ড ভুলে গেলে নিচের "পাসওয়ার্ড ভুলে গেছেন?" চাপুন।'
  : /not confirmed/i.test(m) ? 'ইমেইল এখনো নিশ্চিত করা হয়নি। ইনবক্স বা স্প্যাম ফোল্ডারে পাঠানো লিংকে ক্লিক করুন, অথবা নিচের "নিশ্চিতকরণ লিংক আবার পাঠান" চাপুন।'
  : /rate limit|too many/i.test(m) ? 'অনেকবার চেষ্টা হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।'
  : /failed to fetch|network/i.test(m) ? 'ইন্টারনেট সংযোগ বা সার্ভার পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।' : m;
$('forgot').onclick = async ev => { ev.preventDefault();
  const e = $('le').value.trim(); if (!e) return say('আগে উপরের ঘরে ইমেইল লিখুন, তারপর এটি চাপুন।');
  const { error } = await sb.auth.resetPasswordForEmail(e, { redirectTo: new URL('dashboard.html#profile', location.href).href });
  say(error ? why(error.message) : 'ইমেইলে পাসওয়ার্ড বদলানোর লিংক পাঠানো হয়েছে। লিংকে ঢুকে "পাসওয়ার্ড বদলান" অংশে নতুন পাসওয়ার্ড দিন।');
};
$('resend').onclick = async ev => { ev.preventDefault();
  const e = $('le').value.trim(); if (!e) return say('আগে উপরের ঘরে ইমেইল লিখুন।');
  const { error } = await sb.auth.resend({ type: 'signup', email: e });
  say(error ? why(error.message) : 'নিশ্চিতকরণ লিংক আবার পাঠানো হয়েছে।');
};
$('li').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $('le').value, password: $('lp').value });
  error ? say(why(error.message)) : location.href = next;
};
$('su').onsubmit = async e => {
  e.preventDefault();
  const { data, error } = await sb.auth.signUp({ email: $('se').value, password: $('sp').value,
    options: { data: { full_name: $('sn').value, phone: $('sph').value } } });
  if (error) return say(why(error.message));
  data.session ? location.href = next : say('অ্যাকাউন্ট খোলা হয়েছে। ইমেইলে নিশ্চিতকরণ লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে তারপর লগইন করুন।');
};

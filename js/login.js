const $ = id => document.getElementById(id), say = t => $('msg').textContent = t;
const n = new URLSearchParams(location.search).get('next');
const next = /^[a-z-]+\.html$/.test(n || '') ? n : 'courses.html';
$('li').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $('le').value, password: $('lp').value });
  error ? say('লগইন হয়নি: ' + error.message) : location.href = next;
};
$('su').onsubmit = async e => {
  e.preventDefault();
  const { data, error } = await sb.auth.signUp({ email: $('se').value, password: $('sp').value,
    options: { data: { full_name: $('sn').value, phone: $('sph').value } } });
  if (error) return say(error.message);
  data.session ? location.href = next : say('ইমেইলে নিশ্চিতকরণ লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে তারপর লগইন করুন।');
};

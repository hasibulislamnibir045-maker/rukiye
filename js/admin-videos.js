const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];

// paste many Facebook review links in one go
$('rvf').onsubmit = async e => {
  e.preventDefault();
  const kind = $('rvk').value, rows = $('rvl').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
  const bad = rows.find(r => !/^https:\/\/((www|web|m)\.)?facebook\.com\/(watch\/?\?(.*&)?v=\d+|reel\/\d+|[\w.-]+\/videos\/|video\.php\?(.*&)?v=\d+)/.test(r[0]));
  if (!rows.length || bad) return say('পুরো Facebook ভিডিও লিংক দিন (facebook.com/reel/... বা .../videos/...)। ছোট share লিংক চলবে না।' + (bad ? ' সমস্যা: ' + bad[0] : ''));
  const { data, error } = await sb.from('review_videos').insert(rows.map(r => ({ kind, video_url: r[0], person_name: r[1] || null, title: kind === 'patient' ? 'রোগীর রিভিউ' : 'শিক্ষার্থীর রিভিউ' }))).select();
  if (error || !data?.length) return say('হয়নি: ' + (error?.message || 'অনুমতি আছে?'));
  location.reload();
};

crud({
  table: 'review_videos', flag: 'is_active',
  fields: [
    { k: 'kind', label: 'কোথায় দেখাবে?', type: 'select', options: [['student', 'কোর্স রিভিউ ভিডিও'], ['patient', 'রোগীদের রিভিউ ভিডিও (রোগীর অনুমতি নিয়ে দিন)'], ['strip', 'রিভিউ ভিডিও স্ট্রিপ (চলন্ত লাইন)']] },
    { k: 'video_url', label: 'ভিডিও লিংক (Facebook / YouTube / Drive / mp4)', required: true, url: true },
    { k: 'title', label: 'শিরোনাম', required: true },
    { k: 'person_name', label: 'রিভিউদাতার নাম (ঐচ্ছিক)' },
    { k: 'designation', label: 'পরিচয়, যেমন: শিক্ষার্থী, ব্যাচ ০১ (ঐচ্ছিক)' },
    { k: 'quote', label: 'সংক্ষিপ্ত কথা (ঐচ্ছিক)' },
    { k: 'thumb_url', label: 'থাম্বনেইল লিংক (ঐচ্ছিক, YouTube হলে লাগবে না)', url: true },
    { k: 'sort_order', label: 'ক্রম (ছোট সংখ্যা আগে)', type: 'number', default: 100 },
  ],
  title: r => ({ strip: '[স্ট্রিপ] ', patient: '[রোগী] ' }[r.kind] || '[কোর্স] ') + r.title,
  extra: r => r.video_url,
  onInput: (i, box) => {
    const src = i.thumb_url.value.trim() || (ytId(i.video_url.value) ? `https://i.ytimg.com/vi/${ytId(i.video_url.value)}/hqdefault.jpg` : '');
    box.innerHTML = '';
    const u = i.video_url.value.trim();
    if (/fb\.watch|facebook\.com\/share\//.test(u)) box.textContent = 'এই ছোট শেয়ার লিংকের ভিডিও সাইটের ভেতরে চলবে না। ভিডিওটি খুলে উপরের ঠিকানা থেকে পুরো লিংক (facebook.com/reel/... বা .../videos/...) দিন।';
    if (/^https:\/\//.test(src)) { const img = document.createElement('img'); img.src = src; img.alt = 'প্রিভিউ'; img.style.cssText = 'max-width:240px;border-radius:10px;display:block'; box.append(img); }
  },
});

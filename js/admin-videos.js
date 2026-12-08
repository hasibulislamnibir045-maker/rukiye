const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];

crud({
  table: 'review_videos', flag: 'is_active',
  fields: [
    { k: 'kind', label: 'কোথায় দেখাবে?', type: 'select', options: [['student', 'শিক্ষার্থীদের রিভিউ ভিডিও (হোমপেজের নিচে)'], ['strip', 'রিভিউ ভিডিও স্ট্রিপ (চলন্ত লাইন)']] },
    { k: 'video_url', label: 'ভিডিও লিংক (YouTube / Drive / mp4)', required: true, url: true },
    { k: 'title', label: 'শিরোনাম', required: true },
    { k: 'person_name', label: 'রিভিউদাতার নাম (ঐচ্ছিক)' },
    { k: 'designation', label: 'পরিচয়, যেমন: শিক্ষার্থী, ব্যাচ ০১ (ঐচ্ছিক)' },
    { k: 'quote', label: 'সংক্ষিপ্ত কথা (ঐচ্ছিক)' },
    { k: 'thumb_url', label: 'থাম্বনেইল লিংক (ঐচ্ছিক, YouTube হলে লাগবে না)', url: true },
    { k: 'sort_order', label: 'ক্রম (ছোট সংখ্যা আগে)', type: 'number', default: 100 },
  ],
  title: r => (r.kind === 'strip' ? '[স্ট্রিপ] ' : '[শিক্ষার্থী] ') + r.title,
  extra: r => r.video_url,
  onInput: (i, box) => {
    const src = i.thumb_url.value.trim() || (ytId(i.video_url.value) ? `https://i.ytimg.com/vi/${ytId(i.video_url.value)}/hqdefault.jpg` : '');
    box.innerHTML = '';
    if (/^https:\/\//.test(src)) { const img = document.createElement('img'); img.src = src; img.alt = 'প্রিভিউ'; img.style.cssText = 'max-width:240px;border-radius:10px;display:block'; box.append(img); }
  },
});

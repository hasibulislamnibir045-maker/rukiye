const order = { k: 'sort_order', label: 'ক্রম (ছোট সংখ্যা আগে)', type: 'number', default: 100 };

(async () => {
  const { data: cats } = await sb.from('islamic_categories').select('id,name,slug').order('sort_order');
  const catOptions = (cats || []).filter(c => !['audio', 'masail'].includes(c.slug)).map(c => [c.id, c.name]);
  const sections = {
    'রোগী/শিক্ষার্থীর লিখিত রিভিউ': {
      table: 'testimonials', flag: 'is_active', defaults: { is_approved: true },
      fields: [
        { k: 'kind', label: 'কার রিভিউ?', type: 'select', options: [['patient', 'রোগী'], ['student', 'শিক্ষার্থী']] },
        { k: 'name', label: 'নাম', required: true },
        { k: 'designation', label: 'পরিচয় (ঐচ্ছিক)' },
        { k: 'content', label: 'রিভিউ', type: 'longtext', required: true },
        { k: 'rating', label: 'রেটিং', type: 'select', options: [[5, '★★★★★'], [4, '★★★★'], [3, '★★★'], [2, '★★'], [1, '★']] },
        { k: 'photo_url', label: 'ছবি (রোগীর ছবি শুধু অনুমতি থাকলে)', url: true, upload: 'image/*' },
        { k: 'course_name', label: 'কোর্সের নাম (শিক্ষার্থী হলে)' },
        { k: 'video_url', label: 'ভিডিও রিভিউ লিংক (ঐচ্ছিক)', url: true },
        order,
      ],
      title: r => (r.kind === 'patient' ? '[রোগী] ' : '[শিক্ষার্থী] ') + r.name, extra: r => r.content,
    },
    'লাইব্রেরি: আয়াত, দোয়া, আমল': {
      table: 'knowledge_items', flag: 'is_active',
      fields: [
        { k: 'category_id', label: 'বিভাগ', type: 'select', options: catOptions, required: true },
        { k: 'title', label: 'শিরোনাম', required: true },
        { k: 'arabic', label: 'আরবি', type: 'longtext' },
        { k: 'pronunciation', label: 'উচ্চারণ', type: 'longtext' },
        { k: 'translation', label: 'অর্থ', type: 'longtext' },
        { k: 'description', label: 'বিবরণ', type: 'longtext' },
        { k: 'reference', label: 'সূত্র (সূরা/হাদিস নম্বর)' },
        { k: 'audio_url', label: 'অডিও (mp3)', url: true, upload: 'audio/*' },
        { k: 'image_url', label: 'ছবি', url: true, upload: 'image/*' },
        { k: 'pdf_url', label: 'PDF', url: true, upload: 'application/pdf' },
        order,
      ],
      title: r => r.title, extra: r => r.reference || '',
    },
    'লাইব্রেরি: অডিও': {
      table: 'audio_library', flag: 'is_active',
      fields: [
        { k: 'title', label: 'শিরোনাম', required: true },
        { k: 'reciter', label: 'ক্বারী' },
        { k: 'audio_url', label: 'অডিও (mp3)', required: true, url: true, upload: 'audio/*' },
        order,
      ],
      title: r => r.title, extra: r => r.reciter || '',
    },
    'লাইব্রেরি: মাসআলা': {
      table: 'masail', flag: 'is_published', order: 'created_at',
      fields: [
        { k: 'question', label: 'প্রশ্ন', required: true },
        { k: 'answer', label: 'উত্তর', type: 'longtext', required: true },
      ],
      title: r => r.question, extra: r => r.answer,
    },
  };
  const sel = $('sec');
  Object.keys(sections).forEach(n => sel.append(el('option', n)));
  sel.onchange = () => { say(''); crud(sections[sel.value]); };
  sel.onchange();
})();

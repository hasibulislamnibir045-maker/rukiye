const order = { k: 'sort_order', label: 'ক্রম (ছোট সংখ্যা আগে)', type: 'number', default: 100 };
const sections = {
  'অ্যাপয়েন্টমেন্ট আবেদন': {
    table: 'appointments', noAdd: true, noDelete: true, order: 'created_at', newestFirst: true,
    fields: [
      { k: 'status', label: 'অবস্থা', type: 'select', options: [['pending', 'অপেক্ষায়'], ['approved', 'অনুমোদিত'], ['rejected', 'প্রত্যাখ্যাত'], ['completed', 'সম্পন্ন'], ['cancelled', 'বাতিল']] },
      { k: 'admin_note', label: 'রোগীর জন্য নির্দেশনা (রোগী দেখতে পাবেন)', type: 'longtext' },
    ],
    title: r => `${r.full_name || 'নাম নেই'} · ${r.phone || '—'} · ${r.status}`,
    extra: r => [r.service_title, r.preferred_date, r.preferred_time, r.notes || r.patient_message].filter(Boolean).join(' · '),
  },
  'হোমপেজ সেকশন (ক্রম ও দেখানো/লুকানো)': {
    table: 'homepage_sections', flag: 'is_enabled', noAdd: true, noDelete: true,
    keep: r => !['announcement', 'hero', 'knowledge'].includes(r.section_key), // old keys with no section of their own
    fields: [order], title: r => `${r.sort_order}. ${r.title || r.section_key}`,
  },
  'ব্যানার স্লাইড (পেছনের ছবি)': {
    table: 'hero_slides', flag: 'is_active',
    fields: [
      { k: 'image_url', label: 'ব্যানারের ছবি (চওড়া ছবি দিন)', url: true, upload: 'image/*' },
      { k: 'title', label: 'শিরোনাম (ঐচ্ছিক)' },
      { k: 'subtitle', label: 'পরিচিতি লেখা (ঐচ্ছিক)', type: 'longtext' },
      { k: 'ayah_arabic', label: 'আরবি আয়াত (ঐচ্ছিক)', type: 'longtext' },
      { k: 'ayah_translation', label: 'বাংলা অনুবাদ ও সূত্র (ঐচ্ছিক)', type: 'longtext' },
      order,
    ],
    prepare: row => { row.title ||= ''; },
    title: r => r.title || `ছবি স্লাইড (ক্রম ${r.sort_order})`,
  },
  'রুকইয়াহ সেবা': {
    table: 'services', flag: 'is_active', order: 'title',
    fields: [
      { k: 'title', label: 'সেবার নাম', required: true },
      { k: 'description', label: 'সংক্ষিপ্ত বিবরণ', type: 'longtext' },
      { k: 'details', label: 'বিস্তারিত ও রোগীর নির্দেশনা', type: 'longtext' },
      { k: 'image_url', label: 'ছবি', url: true, upload: 'image/*' },
    ],
    prepare: (row, editing) => { if (!editing) row.slug = 'service-' + Date.now().toString(36); },
    title: r => r.title, extra: r => r.description || '',
  },
  'নেভিগেশন মেনু (উপরের লিংক)': {
    table: 'navigation_menus', flag: 'is_active',
    fields: [
      { k: 'label', label: 'মেনুর নাম', required: true },
      { k: 'url', label: 'লিংক (যেমন courses.html, #contact, https://...)', required: true, href: true },
      order,
    ],
    title: r => `${r.sort_order}. ${r.label}`, extra: r => r.url,
  },
  'ব্লগ': {
    table: 'blogs', flag: 'is_published', order: 'created_at', newestFirst: true,
    fields: [
      { k: 'title', label: 'শিরোনাম', required: true },
      { k: 'excerpt', label: 'সারাংশ', type: 'longtext' },
      { k: 'content', label: 'মূল লেখা', type: 'longtext', required: true },
      { k: 'cover_url', label: 'কভার ছবি', url: true, upload: 'image/*' },
      { k: 'published_at', label: 'প্রকাশের সময় (খালি = এখনই)', type: 'datetime-local' },
    ],
    prepare: (row, editing) => {
      row.published_at ||= new Date().toISOString();
      if (!editing) row.slug = 'post-' + Date.now().toString(36);
    },
    title: r => r.title, extra: r => r.excerpt || '',
  },
  'ইভেন্ট ও ঘোষণা': {
    table: 'events', flag: 'is_active', order: 'starts_at',
    fields: [
      { k: 'kind', label: 'ধরন', type: 'select', options: [['batch', 'নতুন ব্যাচ'], ['zoom', 'Zoom ক্লাস'], ['seminar', 'সেমিনার'], ['course', 'বিশেষ কোর্স'], ['announcement', 'ঘোষণা']] },
      { k: 'title', label: 'শিরোনাম', required: true },
      { k: 'details', label: 'বিস্তারিত', type: 'longtext' },
      { k: 'starts_at', label: 'তারিখ ও সময়', type: 'datetime-local' },
      { k: 'link_url', label: 'লিংক (সবাই দেখতে পাবে, গোপন Zoom লিংক দেবেন না)', url: true },
    ],
    title: r => r.title,
  },
  'সাধারণ প্রশ্ন (FAQ)': {
    table: 'faqs', flag: 'is_active',
    fields: [{ k: 'question', label: 'প্রশ্ন', required: true }, { k: 'answer', label: 'উত্তর', type: 'longtext', required: true }, order],
    title: r => r.question, extra: r => r.answer,
  },
};
const sel = $('sec');
Object.keys(sections).forEach(n => sel.append(el('option', n)));
sel.onchange = () => { say(''); $('list').innerHTML = ''; crud(sections[sel.value]); };
if (location.hash === '#banner') sel.value = 'ব্যানার স্লাইড (পেছনের ছবি)';
sel.onchange();

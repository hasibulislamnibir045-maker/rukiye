// Students, payments, live classes, course/batch editing, newsletter
(async () => {
  const [{ data: courses }, { data: batches }] = await Promise.all([sb.from('courses').select('id,title'), sb.from('batches').select('id,name')]);
  const opts = (list, key) => (list || []).map(x => [x.id, x[key]]);
  const when = v => v ? new Date(v).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const sections = {
    class: ['লাইভ ক্লাস (Zoom)', {
      table: 'class_sessions', order: 'starts_at', newestFirst: true,
      fields: [
        { k: 'batch_id', label: 'ব্যাচ', type: 'select', options: opts(batches, 'name'), required: true },
        { k: 'title', label: 'ক্লাসের বিষয়', required: true },
        { k: 'starts_at', label: 'তারিখ ও সময়', type: 'datetime-local', required: true },
        { k: 'zoom_url', label: 'Zoom লিংক (শুধু ভর্তি শিক্ষার্থী দেখবে)', url: true },
        { k: 'status', label: 'অবস্থা', type: 'select', options: [['scheduled', 'নির্ধারিত'], ['live', 'লাইভ'], ['completed', 'সম্পন্ন'], ['cancelled', 'বাতিল']] },
        { k: 'description', label: 'বিবরণ', type: 'longtext' }
      ],
      title: r => r.title, extra: r => `${when(r.starts_at)} · ${r.status}`
    }],
    users: ['শিক্ষার্থী ও ব্যবহারকারী', {
      table: 'profiles', noAdd: true, noDelete: true, order: 'created_at', newestFirst: true,
      fields: [{ k: 'full_name', label: 'নাম' }, { k: 'phone', label: 'মোবাইল' }, { k: 'address', label: 'ঠিকানা', type: 'longtext' }],
      title: r => r.full_name || 'নাম নেই', extra: r => [r.phone, r.address].filter(Boolean).join(' · ')
    }],
    pay: ['পেমেন্ট', {
      table: 'payments', noAdd: true, noDelete: true, order: 'created_at', newestFirst: true,
      fields: [{ k: 'status', label: 'অবস্থা', type: 'select', options: [['pending', 'যাচাই বাকি'], ['paid', 'পরিশোধিত'], ['failed', 'ব্যর্থ'], ['refunded', 'ফেরত']] }],
      title: r => `৳${r.amount_bdt ?? '—'} · ${r.method || ''} · ${r.status}`, extra: r => `TrxID: ${r.trx_id || '—'} · ${when(r.created_at)}`
    }],
    course: ['কোর্স সম্পাদনা', {
      table: 'courses', flag: 'is_published', noAdd: true, noDelete: true, order: 'created_at',
      fields: [{ k: 'title', label: 'কোর্সের নাম', required: true }, { k: 'description', label: 'বিবরণ', type: 'longtext' }, { k: 'fee_bdt', label: 'ফি (৳)', type: 'number', default: 0 }, { k: 'duration_days', label: 'মেয়াদ (দিন)', type: 'number', default: 25 }],
      title: r => r.title, extra: r => `৳${r.fee_bdt} · ${r.duration_days} দিন`
    }],
    batch: ['ব্যাচ সম্পাদনা', {
      table: 'batches', noAdd: true, noDelete: true, order: 'starts_on', newestFirst: true,
      fields: [{ k: 'course_id', label: 'কোর্স', type: 'select', options: opts(courses, 'title') }, { k: 'name', label: 'ব্যাচের নাম', required: true }, { k: 'starts_on', label: 'শুরুর তারিখ', type: 'date' }, { k: 'seats', label: 'আসন', type: 'number', default: 0 }],
      title: r => r.name, extra: r => `শুরু ${r.starts_on || '—'} · আসন ${r.seats}`
    }],
    subs: ['নিউজলেটার গ্রাহক', {
      table: 'subscribers', noAdd: true, order: 'created_at', newestFirst: true,
      fields: [{ k: 'email', label: 'ইমেইল', required: true }], title: r => r.email, extra: r => when(r.created_at)
    }]
  };
  const sel = $('sec');
  Object.entries(sections).forEach(([k, [name]]) => { const o = el('option', name); o.value = k; sel.append(o); });
  const want = new URLSearchParams(location.search).get('s');
  if (sections[want]) sel.value = want;
  sel.onchange = () => { say(''); $('list').innerHTML = ''; crud(sections[sel.value][1]); };
  sel.onchange();
})();

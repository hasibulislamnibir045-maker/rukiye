(async () => {
  const { data } = await sb.from('site_settings').select('key,value').in('key', ['instructor_name', 'instructor_image', 'instructor_bio']);
  const s = Object.fromEntries((data || []).map(r => [r.key, r.value]));
  if (s.instructor_name) $('r-name').textContent = s.instructor_name;
  if (s.instructor_bio) $('r-bio').textContent = s.instructor_bio;
  if (isLink(s.instructor_image)) { $('r-photo').src = s.instructor_image; $('r-photo').hidden = false; }
})();

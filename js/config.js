// Supabase → Project Settings → API থেকে এই দুটি মান বসান।
// শুধু anon (public) key দিন। service_role key কখনো এখানে দেবেন না।
const SUPABASE_URL = 'https://ffkblocxfcjvidsilubj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZma2Jsb2N4ZmNqdmlkc2lsdWJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MjYxMzUsImV4cCI6MjExMjEwMjEzNX0.fcAVUM2ESgJiG4VEOn6tZ1iFg3fn2zI7anqJHk5UeIs';
// The site runs one course (in repeating Zoom batches). This picks it: has batches, then 25 days, then oldest.
window.mainCourse = (courses, batches) => {
  const score = c => (c.batches?.length || (batches || []).some(b => b.course_id === c.id) ? 2 : 0) + (c.duration_days === 25 ? 1 : 0);
  return [...(courses || [])].sort((a, b) => score(b) - score(a) || (a.created_at || '').localeCompare(b.created_at || ''))[0];
};
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

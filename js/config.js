// Supabase → Project Settings → API থেকে এই দুটি মান বসান।
// শুধু anon (public) key দিন। service_role key কখনো এখানে দেবেন না।
const SUPABASE_URL = 'https://ffkblocxfcjvidsilubj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZma2Jsb2N4ZmNqdmlkc2lsdWJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MjYxMzUsImV4cCI6MjExMjEwMjEzNX0.fcAVUM2ESgJiG4VEOn6tZ1iFg3fn2zI7anqJHk5UeIs';
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Supabase → Project Settings → API থেকে এই দুটি মান বসান।
// শুধু anon (public) key দিন। service_role key কখনো এখানে দেবেন না।
const SUPABASE_URL = 'PASTE_PROJECT_URL';
const SUPABASE_ANON_KEY = 'PASTE_ANON_KEY';
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

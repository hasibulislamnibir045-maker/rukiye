// Supabase → Project Settings → API থেকে এই দুটি মান বসান।
// শুধু anon (public) key দিন। service_role key কখনো এখানে দেবেন না।
const SUPABASE_URL = 'https://ffkblocxfcjvidsilubj.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_GvG-_y6-luIm_trm9Xyf-w_3DuTdv7J';
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

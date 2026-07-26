import { createClient } from '@supabase/supabase-js'

// Client-safe only — the anon key relies entirely on RLS (see
// supabase/migrations/0002_grants_and_rls.sql) to restrict what it can
// actually do. Never import the service role key here.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

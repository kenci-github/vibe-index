import { createClient } from '@supabase/supabase-js'

/** Server only: the service role key bypasses row level security. Call it inside a handler, since builds run without the key. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

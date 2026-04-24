import { createClient } from '@supabase/supabase-js';

import type { Database } from '../../types/database.types';

export function createSupabaseBrowserClient() {
  // Note: keep these references static so Next.js can inline NEXT_PUBLIC_ vars in the client bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_URL');
  if (!anonKey) throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_ANON_KEY');

  return createClient<Database>(url, anonKey);
}

import 'server-only';

import { createClient } from '@supabase/supabase-js';

import type { Database } from '../../types/database.types';

/**
 * WARNING:
 * - This client uses `SUPABASE_SERVICE_ROLE_KEY` and must ONLY run on the server.
 * - Never import this module from client components or browser bundles.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseAdminClient() must only be called server-side.');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_URL');
  if (!serviceRoleKey) throw new Error('Missing environment variable: SUPABASE_SERVICE_ROLE_KEY');

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

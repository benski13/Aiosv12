// lib/supabase/server.ts — server components + API routes
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function createSupabaseServer() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set() {
          /* noop in single-user mock mode */
        },
        remove() {
          /* noop */
        }
      }
    }
  );
}

/** Admin client — bypasses RLS. Use ONLY in server code. */
export function createSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

export const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

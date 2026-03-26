import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "@/lib/supabase";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { supabaseKey, supabaseUrl } = getSupabaseEnv();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cookie yozolmaydi; proxy bu ishni qoplaydi.
        }
      },
    },
  });
}

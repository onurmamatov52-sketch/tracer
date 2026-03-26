const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

export const hasSupabaseEnv = Boolean(supabaseUrl && supabaseKey)

export function getSupabaseEnv() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase environment variables topilmadi. NEXT_PUBLIC_SUPABASE_URL va NEXT_PUBLIC_SUPABASE_ANON_KEY yoki NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ni sozlang.",
    )
  }

  return {
    supabaseUrl,
    supabaseKey,
  }
}

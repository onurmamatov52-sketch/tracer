import { redirect } from "next/navigation";
import { getUserHabits } from "@/lib/habits-server";
import { hasSupabaseEnv } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function getDashboardPageData() {
  if (!hasSupabaseEnv) {
    redirect("/login");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const habits = await getUserHabits(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.user_metadata?.full_name ?? null,
      metadata: user.user_metadata ?? {},
    },
    initialHabits: habits,
    shouldSeedDefaults: habits.length === 0 && !user.user_metadata?.habits_seeded,
  };
}

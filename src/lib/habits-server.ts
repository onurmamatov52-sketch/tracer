import { withDerivedMetrics } from "@/components/dashboard/dashboard-data";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import type { HabitLog, HabitWithLogs } from "@/types";

type HabitLogRow = {
  id: string;
  habit_id: string;
  date: string;
  completed: boolean;
  created_at: string | null;
};

type HabitRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  icon: string;
  color: string;
  created_at: string;
  updated_at: string;
  habit_logs?: HabitLogRow[] | null;
};

function normalizeHabitLog(log: HabitLogRow): HabitLog {
  const createdAt = log.created_at ?? `${log.date}T00:00:00.000Z`;

  return {
    id: log.id,
    habit_id: log.habit_id,
    date: log.date,
    completed: log.completed,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function normalizeHabit(row: HabitRow): HabitWithLogs {
  const habitLogs = (row.habit_logs ?? [])
    .map(normalizeHabitLog)
    .sort((left, right) => left.date.localeCompare(right.date));

  return withDerivedMetrics({
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    icon: row.icon,
    color: row.color,
    created_at: row.created_at,
    updated_at: row.updated_at,
    streak: 0,
    completedToday: false,
    completionRate: 0,
    habit_logs: habitLogs,
  });
}

export async function getUserHabits(userId: string): Promise<HabitWithLogs[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("habits")
    .select(
      "id, user_id, title, description, icon, color, created_at, updated_at, habit_logs(id, habit_id, date, completed, created_at)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Habitlarni yuklashda xato: ${error.message}`);
  }

  return ((data ?? []) as HabitRow[]).map(normalizeHabit);
}

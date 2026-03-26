export interface Habit {
    id: string
    user_id: string
    title: string
    description: string | null
    icon: string
    color: string
    created_at: string
    updated_at: string
    streak: number
    completedToday: boolean
    completionRate: number
    habit_logs: HabitLog[]
}

export interface HabitLog {
    id: string
    habit_id: string
    date: string
    completed: boolean
    created_at: string
    updated_at: string
}

export type HabitWithLogs = Habit & {
    habit_logs: HabitLog[]
}

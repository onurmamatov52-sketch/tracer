import { getTodayString } from "@/lib/utils";
import type { HabitLog, HabitWithLogs } from "@/types";

export type Theme = "light" | "dark";
export type NavId = "dashboard" | "habits" | "analytics" | "settings";

export type HabitSeed = {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  pattern: string;
};

export type WeeklyPoint = {
  date: string;
  label: string;
  completed: number;
  total: number;
  percent: number;
};

export type TrendPoint = {
  label: string;
  value: number;
  completed: number;
  goal: number;
};

const DAY_LABELS = ["Yak", "Du", "Se", "Cho", "Pay", "Ju", "Sha"];

const HABIT_SEEDS: HabitSeed[] = [
  {
    id: "water",
    title: "Hydration ritual",
    description: "Kun davomida suv balansini ushlab turish va energiyani pasaytirmaslik.",
    icon: "H",
    color: "#2db49a",
    pattern: "1111110 1111110 1111011 1101111",
  },
  {
    id: "reading",
    title: "20 daqiqa o'qish",
    description: "Har kuni kamida bitta bo'lim o'qib, e'tiborni chuqurlashtirish.",
    icon: "O",
    color: "#4f7cff",
    pattern: "1101101 0110110 1110011 0110110",
  },
  {
    id: "walk",
    title: "Kechki yurish",
    description: "Ishdan keyin 15 daqiqa yurib, tanani va fikrni tozalash.",
    icon: "Y",
    color: "#f59e0b",
    pattern: "1011101 1010111 0101110 1110101",
  },
  {
    id: "focus",
    title: "Deep focus session",
    description: "Chalg'ituvchilarsiz 45 daqiqalik fokus blokini yakunlash.",
    icon: "F",
    color: "#8b5cf6",
    pattern: "1110111 1101110 1111100 1110111",
  },
];

function shiftDate(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

export function toIsoDate(date: Date) {
  return date.toISOString().split("T")[0];
}

export function buildRecentDates(length: number) {
  return Array.from({ length }, (_, index) =>
    toIsoDate(shiftDate(new Date(), index - length + 1)),
  );
}

export function getDayLabel(dateString: string) {
  return DAY_LABELS[new Date(`${dateString}T12:00:00`).getDay()] ?? "Kun";
}

function patternToBooleans(pattern: string) {
  return pattern
    .replace(/\s/g, "")
    .split("")
    .map((value) => value === "1");
}

function createHabitLogs(habitId: string, pattern: string): HabitLog[] {
  const dates = buildRecentDates(pattern.replace(/\s/g, "").length);

  return patternToBooleans(pattern).map((completed, index) => ({
    id: `${habitId}-${dates[index]}`,
    habit_id: habitId,
    date: dates[index],
    completed,
    created_at: `${dates[index]}T07:00:00.000Z`,
    updated_at: `${dates[index]}T07:00:00.000Z`,
  }));
}

function calculateCompletionRate(logs: HabitLog[]) {
  if (!logs.length) {
    return 0;
  }

  const completedCount = logs.filter((log) => log.completed).length;
  return Math.round((completedCount / logs.length) * 100);
}

function calculateStreak(logs: HabitLog[]) {
  const completionMap = new Map(logs.map((log) => [log.date, log.completed]));
  let streak = 0;

  for (let offset = 0; offset < 28; offset += 1) {
    const date = toIsoDate(shiftDate(new Date(), -offset));
    const completed = completionMap.get(date) ?? false;

    if (completed) {
      streak += 1;
      continue;
    }

    if (offset === 0) {
      continue;
    }

    break;
  }

  return streak;
}

export function withDerivedMetrics(habit: HabitWithLogs): HabitWithLogs {
  const today = getTodayString();
  const completionMap = new Map(habit.habit_logs.map((log) => [log.date, log.completed]));

  return {
    ...habit,
    completedToday: completionMap.get(today) ?? false,
    completionRate: calculateCompletionRate(habit.habit_logs),
    streak: calculateStreak(habit.habit_logs),
  };
}

export const initialHabits: HabitWithLogs[] = HABIT_SEEDS.map((seed) =>
  withDerivedMetrics({
    id: seed.id,
    user_id: "demo-user",
    title: seed.title,
    description: seed.description,
    icon: seed.icon,
    color: seed.color,
    created_at: `${buildRecentDates(28)[0]}T07:00:00.000Z`,
    updated_at: `${getTodayString()}T07:00:00.000Z`,
    streak: 0,
    completedToday: false,
    completionRate: 0,
    habit_logs: createHabitLogs(seed.id, seed.pattern),
  }),
);

export function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Xayrli tong";
  if (hour < 18) return "Xayrli kun";
  return "Xayrli kech";
}

export function formatToday() {
  return new Intl.DateTimeFormat("uz-UZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  const savedTheme = window.localStorage.getItem("trasker-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

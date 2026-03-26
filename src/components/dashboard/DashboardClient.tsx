"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HabitCard } from "@/components/habits/HabitCard";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  buildRecentDates,
  formatToday,
  getDayLabel,
  getGreeting,
  getInitialTheme,
  initialHabits as defaultHabits,
  type NavId,
  type Theme,
  type TrendPoint,
  type WeeklyPoint,
  withDerivedMetrics,
} from "@/components/dashboard/dashboard-data";
import {
  AnalyticsIcon,
  BoltIcon,
  CheckIcon,
  DashboardIcon,
  HabitIcon,
  SettingsIcon,
  SparkIcon,
  TrophyIcon,
} from "@/components/dashboard/dashboard-icons";
import {
  MetricCard,
  NavigationButton,
  PreferenceSwitch,
  ProgressRing,
  ThemeToggle,
  TrendLineChart,
  WeeklyBarChart,
} from "@/components/dashboard/dashboard-primitives";
import { logoutAction } from "@/lib/auth/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { cn } from "@/lib/utils";
import type { HabitWithLogs } from "@/types";

interface DashboardClientProps {
  user: {
    id: string;
    email?: string | null;
    fullName?: string | null;
    metadata?: Record<string, unknown>;
  };
  initialHabits: HabitWithLogs[];
  shouldSeedDefaults: boolean;
  activeNav: NavId;
}

type BadgeItem = {
  label: string;
  description: string;
  unlocked: boolean;
};

type CreateHabitForm = {
  title: string;
  description: string;
  icon: string;
  color: string;
};

const NAV_ITEMS = [
  {
    id: "dashboard" as const,
    href: "/dashboard",
    label: "Asosiy",
    description: "Kunning umumiy ritmi",
    icon: DashboardIcon,
  },
  {
    id: "habits" as const,
    href: "/dashboard/habits",
    label: "Odatlar",
    description: "Bugungi odat kartalari",
    icon: HabitIcon,
  },
  {
    id: "analytics" as const,
    href: "/dashboard/analytics",
    label: "Tahlil",
    description: "Haftalik va oylik trend",
    icon: AnalyticsIcon,
  },
  {
    id: "settings" as const,
    href: "/dashboard/settings",
    label: "Sozlamalar",
    description: "Tema va eslatmalar",
    icon: SettingsIcon,
  },
];

const HABIT_COLORS = ["#2db49a", "#4f7cff", "#f59e0b", "#8b5cf6", "#ef4444", "#14b8a6"];
const DEFAULT_CREATE_HABIT_FORM: CreateHabitForm = {
  title: "",
  description: "",
  icon: "O",
  color: HABIT_COLORS[0],
};

function buildWeeklyPerformance(habits: HabitWithLogs[]): WeeklyPoint[] {
  return buildRecentDates(7).map((date) => {
    const completed = habits.filter(
      (habit) => habit.habit_logs.find((log) => log.date === date)?.completed,
    ).length;

    return {
      date,
      label: getDayLabel(date),
      completed,
      total: habits.length,
      percent: habits.length ? Math.round((completed / habits.length) * 100) : 0,
    };
  });
}

function buildMonthlyPerformance(habits: HabitWithLogs[]): TrendPoint[] {
  const recentDates = buildRecentDates(28);

  return Array.from({ length: 4 }, (_, index) => {
    const dates = recentDates.slice(index * 7, index * 7 + 7);
    const completed = dates.reduce(
      (sum, date) =>
        sum +
        habits.filter((habit) => habit.habit_logs.find((log) => log.date === date)?.completed).length,
      0,
    );
    const goal = dates.length * habits.length;

    return {
      label: `${index + 1}-hafta`,
      value: goal ? Math.round((completed / goal) * 100) : 0,
      completed,
      goal,
    };
  });
}

export function DashboardClient({
  user,
  initialHabits,
  shouldSeedDefaults,
  activeNav,
}: DashboardClientProps) {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const [focusMode, setFocusMode] = useState(true);
  const [smartReminders, setSmartReminders] = useState(true);
  const [habits, setHabits] = useState(initialHabits);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSeedingDefaults, setIsSeedingDefaults] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreatingHabit, setIsCreatingHabit] = useState(false);
  const [createHabitForm, setCreateHabitForm] = useState<CreateHabitForm>(
    DEFAULT_CREATE_HABIT_FORM,
  );
  const hasSeedAttempted = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("trasker-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!shouldSeedDefaults || initialHabits.length > 0 || hasSeedAttempted.current) {
      return;
    }

    let active = true;
    hasSeedAttempted.current = true;

    async function seedDefaultHabits() {
      setIsSeedingDefaults(true);
      setSyncError(null);

      const supabase = createSupabaseBrowserClient();
      let seedWarning: string | null = null;
      const habitsToInsert = defaultHabits.map((habit) => ({
        user_id: user.id,
        title: habit.title,
        description: habit.description,
        icon: habit.icon,
        color: habit.color,
      }));

      const { data: insertedHabits, error: habitsError } = await supabase
        .from("habits")
        .insert(habitsToInsert)
        .select("id, user_id, title, description, icon, color, created_at, updated_at");

      if (habitsError) {
        if (!active) {
          return;
        }

        setSyncError("Default odatlarni Supabase'ga yozib bo'lmadi.");
        setIsSeedingDefaults(false);
        return;
      }

      const logsToInsert = (insertedHabits ?? []).flatMap((habitRow) => {
        const template = defaultHabits.find((item) => item.title === habitRow.title);

        return (template?.habit_logs ?? []).map((log) => ({
          habit_id: habitRow.id,
          date: log.date,
          completed: log.completed,
          created_at: log.created_at,
        }));
      });

      if (logsToInsert.length) {
        const { error: logsError } = await supabase.from("habit_logs").insert(logsToInsert);

        if (logsError && active) {
          seedWarning = "Default loglarni Supabase'ga yozishda xato bo'ldi.";
        }
      }

      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          ...(user.metadata ?? {}),
          habits_seeded: true,
        },
      });

      if (metadataError && !seedWarning) {
        seedWarning = "Seed holatini user metadata'da saqlab bo'lmadi.";
      }

      if (!active) {
        return;
      }

      const seededHabits = (insertedHabits ?? []).map((habitRow) => {
        const template = defaultHabits.find((item) => item.title === habitRow.title);
        const habitLogs =
          template?.habit_logs.map((log) => ({
            ...log,
            id: `${habitRow.id}-${log.date}`,
            habit_id: habitRow.id,
          })) ?? [];

        return withDerivedMetrics({
          ...habitRow,
          streak: 0,
          completedToday: false,
          completionRate: 0,
          habit_logs: habitLogs,
        });
      });

      setHabits(seededHabits);
      setIsSeedingDefaults(false);
      setSyncError(seedWarning);
    }

    void seedDefaultHabits();

    return () => {
      active = false;
    };
  }, [initialHabits.length, shouldSeedDefaults, user.id, user.metadata]);

  const displayName =
    user.fullName?.split(" ")[0] ?? user.email?.split("@")[0] ?? "Foydalanuvchi";
  const profileInitial = displayName.slice(0, 1).toUpperCase();
  const completedCount = habits.filter((habit) => habit.completedToday).length;
  const bestStreak = habits.length ? Math.max(...habits.map((habit) => habit.streak)) : 0;
  const averageProgress = habits.length
    ? Math.round(habits.reduce((sum, habit) => sum + habit.completionRate, 0) / habits.length)
    : 0;
  const openHabits = habits.filter((habit) => !habit.completedToday).length;
  const focusHabit = habits.find((habit) => !habit.completedToday) ?? habits[0];
  const weeklyPerformance = buildWeeklyPerformance(habits);
  const monthlyPerformance = buildMonthlyPerformance(habits);
  const weeklySuccessRate = weeklyPerformance.length
    ? Math.round(
        weeklyPerformance.reduce((sum, item) => sum + item.percent, 0) /
          Math.max(weeklyPerformance.length, 1),
      )
    : 0;
  const completionMomentum = Math.min(
    99,
    Math.round(averageProgress * 0.55 + weeklySuccessRate * 0.45),
  );
  const nextRewardTarget = bestStreak < 7 ? 7 : bestStreak < 14 ? 14 : 21;
  const rewardProgress = Math.min(100, Math.round((bestStreak / nextRewardTarget) * 100));
  const rewardTitle =
    nextRewardTarget === 7 ? "Bronza streak belgisi" : nextRewardTarget === 14 ? "Kumush fokus belgisi" : "Oltin ritual belgisi";
  const quote =
    completedCount === habits.length
      ? "Bugungi ritmni ushladingiz. Kichik g\u2019alabalar katta tizimlarni quradi."
      : bestStreak >= 5
        ? "Momentum paydo bo\u2019lganda intizom ancha yengillashadi."
        : "Har bir kichik check-in ertangi yirik progressning poydevori.";
  const badges: BadgeItem[] = [
    {
      label: "7 kunlik oqim",
      description:
        bestStreak >= 7 ? "Barqaror seriya saqlanyapti." : `${Math.max(7 - bestStreak, 0)} kun qoldi.`,
      unlocked: bestStreak >= 7,
    },
    {
      label: "80% klub",
      description:
        averageProgress >= 80 ? "Odatlar to\u2019plami juda izchil ishlayapti." : `${Math.max(80 - averageProgress, 0)}% qolgan.`,
      unlocked: averageProgress >= 80,
    },
    {
      label: "Mukammal kun",
      description:
        completedCount === habits.length ? "Bugungi barcha odatlar yopildi." : `${Math.max(habits.length - completedCount, 0)} ta odat qolgan.`,
      unlocked: completedCount === habits.length,
    },
  ];

  function handleToggle(habitId: string, date: string, completed: boolean) {
    const previousHabits = habits;
    const now = new Date().toISOString();
    setSyncError(null);

    setHabits((currentHabits) =>
      currentHabits.map((habit) => {
        if (habit.id !== habitId) return habit;

        const existingLog = habit.habit_logs.find((log) => log.date === date);
        const habitLogs = existingLog
          ? habit.habit_logs.map((log) =>
              log.date === date ? { ...log, completed, updated_at: now } : log,
            )
          : [
              ...habit.habit_logs,
              {
                id: `${habit.id}-${date}`,
                habit_id: habit.id,
                date,
                completed,
                created_at: now,
                updated_at: now,
              },
            ].sort((left, right) => left.date.localeCompare(right.date));

        return withDerivedMetrics({ ...habit, updated_at: now, habit_logs: habitLogs });
      }),
    );

    void (async () => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("habit_logs").upsert(
        {
          habit_id: habitId,
          date,
          completed,
        },
        { onConflict: "habit_id,date" },
      );

      if (error) {
        setHabits(previousHabits);
        setSyncError("Habit holatini Supabase'da saqlab bo'lmadi.");
      }
    })();
  }

  function handleEdit(habitToEdit: HabitWithLogs) {
    const previousHabits = habits;
    const nextDescription = habitToEdit.description?.includes("Fokus oynasi")
      ? habitToEdit.description.replace(/ \| Fokus oynasi: .+$/, "")
      : `${habitToEdit.description} | Fokus oynasi: 19:00 - 19:45`;

    setSyncError(null);
    setHabits((currentHabits) =>
      currentHabits.map((habit) =>
        habit.id === habitToEdit.id
          ? {
              ...habit,
              description: nextDescription,
            }
          : habit,
      ),
    );

    void (async () => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("habits")
        .update({ description: nextDescription })
        .eq("id", habitToEdit.id);

      if (error) {
        setHabits(previousHabits);
        setSyncError("Habit tavsifini Supabase'da yangilab bo'lmadi.");
      }
    })();
  }

  function handleDelete(habitId: string) {
    const previousHabits = habits;
    setSyncError(null);
    setHabits((currentHabits) => currentHabits.filter((habit) => habit.id !== habitId));

    void (async () => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("habits").delete().eq("id", habitId);

      if (error) {
        setHabits(previousHabits);
        setSyncError("Habitni Supabase'dan o'chirib bo'lmadi.");
      }
    })();
  }

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  function handleCreateFormChange<K extends keyof CreateHabitForm>(
    key: K,
    value: CreateHabitForm[K],
  ) {
    setCreateHabitForm((currentForm) => ({ ...currentForm, [key]: value }));
  }

  async function handleCreateHabit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = createHabitForm.title.trim();
    const description = createHabitForm.description.trim();
    const icon = createHabitForm.icon.trim().slice(0, 2) || "O";

    if (!title) {
      setSyncError("Yangi odat uchun nom kiriting.");
      return;
    }

    setIsCreatingHabit(true);
    setSyncError(null);

    const supabase = createSupabaseBrowserClient();
    const { data: insertedHabit, error } = await supabase
      .from("habits")
      .insert({
        user_id: user.id,
        title,
        description: description || null,
        icon,
        color: createHabitForm.color,
      })
      .select("id, user_id, title, description, icon, color, created_at, updated_at")
      .single();

    if (error || !insertedHabit) {
      setIsCreatingHabit(false);
      setSyncError("Yangi odatni Supabase'ga yozib bo'lmadi.");
      return;
    }

    const nextHabit = withDerivedMetrics({
      ...insertedHabit,
      streak: 0,
      completedToday: false,
      completionRate: 0,
      habit_logs: [],
    });

    setHabits((currentHabits) => [...currentHabits, nextHabit]);
    setCreateHabitForm(DEFAULT_CREATE_HABIT_FORM);
    setIsCreatingHabit(false);
    setIsCreateOpen(false);
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-4rem] top-16 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-16 h-52 w-52 rounded-full bg-blue-400/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-[1520px] gap-5 px-4 py-4 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:px-8 lg:py-8">
        <aside className="lg:sticky lg:top-8 lg:h-[calc(100vh-4rem)]">
          <Card className="h-full border-border/55 bg-surface/78 backdrop-blur-md">
            <CardContent className="flex h-full flex-col gap-6 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-primary">Trasker</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">Kun ritmi</h2>
                </div>
                <div className="hidden lg:block">
                  <ThemeToggle theme={theme} onToggle={toggleTheme} />
                </div>
              </div>

              <div className="rounded-[1.6rem] bg-secondary/70 p-4 lg:hidden">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{displayName}</p>
                    <p className="text-xs text-muted-foreground">Mobil boshqaruv paneli</p>
                  </div>
                  <ThemeToggle theme={theme} onToggle={toggleTheme} />
                </div>
              </div>

              <nav className="grid gap-2">
                {NAV_ITEMS.map((item) => (
                  <NavigationButton
                    key={item.id}
                    label={item.label}
                    description={item.description}
                    icon={item.icon}
                    active={item.id === activeNav}
                    href={item.href}
                  />
                ))}
              </nav>

              <div className="rounded-[1.45rem] border border-border/55 bg-[linear-gradient(140deg,rgba(45,180,150,0.1)_0%,rgba(79,124,255,0.06)_100%)] p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Keyingi badge</p>
                <p className="mt-2 text-lg font-semibold">{rewardTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Yana {Math.max(nextRewardTarget - bestStreak, 0)} kun ritmni ushlasangiz, yangi badge ochiladi.
                </p>
                <div className="mt-4 h-2 rounded-full bg-background/80">
                  <div className="h-2 rounded-full bg-[linear-gradient(90deg,#2db49a_0%,#4f7cff_100%)]" style={{ width: `${Math.max(rewardProgress, 8)}%` }} />
                </div>
              </div>

              <div className="hidden rounded-[1.45rem] border border-border/55 bg-secondary/60 p-4 lg:block">
                <ProgressRing
                  value={completionMomentum}
                  label="Izchillik"
                  caption={`${completedCount}/${habits.length} ta odat bugun yopildi`}
                />
              </div>

              <form action={logoutAction} className="mt-auto">
                <Button type="submit" variant="outline" className="w-full rounded-[1.4rem] border-border/80 bg-background/60">
                  Chiqish
                </Button>
              </form>
            </CardContent>
          </Card>
        </aside>

        <main className="space-y-6">
          {isSeedingDefaults ? (
            <Card className="border-primary/20 bg-primary/10">
              <CardContent className="p-4">
                <p className="text-sm font-medium text-primary">
                  Default odatlar akkauntingiz uchun Supabase&apos;ga yozilmoqda...
                </p>
              </CardContent>
            </Card>
          ) : null}

          {syncError ? (
            <Card className="border-amber-500/20 bg-amber-500/10">
              <CardContent className="p-4">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                  {syncError}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {activeNav === "dashboard" ? (
            <>
              <section className="grid gap-6 xl:grid-cols-[minmax(0,1.22fr)_360px]">
                <Card className="overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md">
                  <CardContent className="relative p-6 sm:p-7">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(45,180,150,0.12),transparent_26%),radial-gradient(circle_at_bottom_left,rgba(79,124,255,0.08),transparent_28%)]" />
                    <div className="relative flex flex-col gap-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-3">
                          <p className="text-sm capitalize text-muted-foreground">{formatToday()}</p>
                          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl xl:text-[3.15rem]">{getGreeting()}, {displayName}</h1>
                          <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                            {"Bugungi odatlaringizni bir ekranda boshqarish, momentumni yo\u2019qotmaslik va progressni estetik tarzda ko\u2019rish uchun tayyor dashboard."}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">
                            Fokus rejimi {focusMode ? "yoqilgan" : "o\u2019chirilgan"}
                          </Badge>
                          <Badge variant="secondary" className="rounded-full px-3 py-1.5">
                            {weeklySuccessRate}% haftalik ritm
                          </Badge>
                        </div>
                      </div>

                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
                        <div className="space-y-4 rounded-[1.55rem] border border-border/55 bg-background/45 p-5 backdrop-blur-sm">
                          <div className="flex flex-wrap items-center gap-3">
                            <Link
                              href="/dashboard/habits"
                              className={buttonVariants({ className: "rounded-[1rem] px-5" })}
                            >
                              Bugungi odatlar
                            </Link>
                            <Link
                              href="/dashboard/analytics"
                              className={buttonVariants({
                                variant: "outline",
                                className: "rounded-[1rem] border-border/80 bg-surface/70 px-5",
                              })}
                            >
                              {"Tahlilni ko\u2019rish"}
                            </Link>
                          </div>
                          <div className="grid gap-4 md:grid-cols-3">
                            <div className="rounded-[1.2rem] border border-border/50 bg-surface/78 p-4">
                              <p className="text-sm text-muted-foreground">Bugungi fokus</p>
                              <p className="mt-2 text-base font-semibold">{focusHabit ? focusHabit.title : "Barcha odatlar yopilgan"}</p>
                              <p className="mt-1 text-sm text-muted-foreground">{focusHabit ? "Keyingi kichik g&apos;alaba shu kartada." : "Bugun barcha rejalar yakunlangan."}</p>
                            </div>
                            <div className="rounded-[1.2rem] border border-border/50 bg-surface/78 p-4">
                              <p className="text-sm text-muted-foreground">Ochiq bloklar</p>
                              <p className="mt-2 text-base font-semibold">{openHabits} ta qolgan</p>
                              <p className="mt-1 text-sm text-muted-foreground">Eng kuchli progress uchun bugungi blokni yoping.</p>
                            </div>
                            <div className="rounded-[1.2rem] border border-border/50 bg-surface/78 p-4">
                              <p className="text-sm text-muted-foreground">Bugungi eslatma</p>
                              <p className="mt-2 text-base font-semibold leading-snug">{quote}</p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-[1.55rem] border border-border/55 bg-surface/82 p-5 shadow-[0_14px_28px_rgba(15,23,42,0.05)] backdrop-blur-md">
                          <ProgressRing value={completionMomentum} label="Bugungi ritm" caption={`${averageProgress}% umumiy izchillik`} />
                          <div className="mt-5 grid gap-3">
                            <div className="rounded-[1.1rem] border border-border/50 bg-secondary/62 p-4">
                              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Mukofot</p>
                              <p className="mt-2 text-sm font-semibold">{rewardTitle}</p>
                              <p className="mt-1 text-sm text-muted-foreground">Ritm saqlansa, navbatdagi streak badge ochiladi.</p>
                            </div>
                            <div className="rounded-[1.1rem] border border-border/50 bg-secondary/62 p-4">
                              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Eng yaxshi streak</p>
                              <p className="mt-2 text-2xl font-semibold">{bestStreak} kun</p>
                              <p className="mt-1 text-sm text-muted-foreground">Eng barqaror habit ritmi shu hafta yaxshi ko&apos;rinyapti.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-6">
                  <Card className="overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">{profileInitial}</span>
                          <div>
                            <p className="text-lg font-semibold">{displayName}</p>
                            <p className="text-sm text-muted-foreground">{user.email ?? "Supabase user profile"}</p>
                          </div>
                        </div>
                        <ThemeToggle theme={theme} onToggle={toggleTheme} />
                      </div>

                      <div className="mt-5 grid gap-3">
                        <PreferenceSwitch
                          label="Dark mode"
                          description={"Ko\u2019zni kamroq charchatadigan kechki ko\u2019rinish."}
                          enabled={theme === "dark"}
                          onToggle={toggleTheme}
                        />
                        <PreferenceSwitch
                          label="Smart reminders"
                          description={"Tayyor bo\u2019lgan vaqtingizga mos gentle reminder."}
                          enabled={smartReminders}
                          onToggle={() => setSmartReminders(!smartReminders)}
                        />
                        <PreferenceSwitch
                          label="Focus mode"
                          description="Keraksiz shovqinni kamaytirib, asosiy bloklarni ajratadi."
                          enabled={focusMode}
                          onToggle={() => setFocusMode(!focusMode)}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                          <BoltIcon className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-lg font-semibold">Motivatsiya paneli</p>
                          <p className="text-sm text-muted-foreground">Bugun eng yaqin reward va streak badge shu yerda ko&apos;rinadi.</p>
                        </div>
                      </div>
                      <div className="mt-5 rounded-[1.3rem] border border-border/55 bg-[linear-gradient(145deg,rgba(45,180,150,0.08)_0%,rgba(79,124,255,0.08)_100%)] p-5">
                        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Keyingi daraja</p>
                        <p className="mt-2 text-2xl font-semibold">{rewardTitle}</p>
                        <p className="mt-2 text-sm text-muted-foreground">Best streak hozircha {bestStreak} kun. Reward ochilishi uchun ritmni yana bir oz cho&apos;zing.</p>
                        <div className="mt-4 flex items-center gap-3">
                          <Badge variant="secondary" className="rounded-full px-3 py-1.5">{rewardProgress}% tayyor</Badge>
                          <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">Kichik g&apos;alabalar</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard title="Bajarilgan" value={`${completedCount}/${habits.length}`} detail="Bugungi yopilgan odatlar" icon={CheckIcon} accentClassName="bg-[linear-gradient(90deg,#2db49a_0%,#6ee7b7_100%)]" />
                <MetricCard title="Eng yaxshi streak" value={`${bestStreak} kun`} detail="Eng kuchli uzluksiz seriya" icon={TrophyIcon} accentClassName="bg-[linear-gradient(90deg,#f59e0b_0%,#fcd34d_100%)]" />
                <MetricCard title="Umumiy progress" value={`${averageProgress}%`} detail={"Habitlar bo\u2019yicha umumiy progress"} icon={SparkIcon} accentClassName="bg-[linear-gradient(90deg,#4f7cff_0%,#93c5fd_100%)]" />
                <MetricCard title="Haftalik puls" value={`${weeklySuccessRate}%`} detail="Oxirgi 7 kun uchun barqarorlik" icon={AnalyticsIcon} accentClassName="bg-[linear-gradient(90deg,#8b5cf6_0%,#c4b5fd_100%)]" />
              </section>
            </>
          ) : null}

          {activeNav === "habits" ? (
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.22em] text-primary">Kunlik odatlar</p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-tight">Interaktiv habit kartalari</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Har bir kartada streak, 7 kunlik tracker va tezkor completion toggle mavjud.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">Bugun {completedCount} ta bajarildi</Badge>
                  <Badge variant="secondary" className="rounded-full px-3 py-1.5">{habits.length} ta faol odat</Badge>
                  <Button
                    className="rounded-full px-4"
                    onClick={() => setIsCreateOpen((currentValue) => !currentValue)}
                  >
                    {isCreateOpen ? "Yopish" : "Odat qo'shish"}
                  </Button>
                </div>
              </div>

              {isCreateOpen ? (
                <Card className="border-primary/20 bg-surface/85">
                  <CardContent className="p-5">
                    <form className="grid gap-4" onSubmit={handleCreateHabit}>
                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                        <label className="grid gap-2 text-sm">
                          <span className="font-medium">Odat nomi</span>
                          <input
                            value={createHabitForm.title}
                            onChange={(event) => handleCreateFormChange("title", event.target.value)}
                            className="h-11 rounded-2xl border border-border bg-background px-4 outline-none transition focus:border-primary"
                            placeholder="Masalan, 20 daqiqa kitob o'qish"
                          />
                        </label>

                        <label className="grid gap-2 text-sm">
                          <span className="font-medium">Ikonka</span>
                          <input
                            value={createHabitForm.icon}
                            onChange={(event) => handleCreateFormChange("icon", event.target.value)}
                            className="h-11 rounded-2xl border border-border bg-background px-4 outline-none transition focus:border-primary"
                            placeholder="O"
                            maxLength={2}
                          />
                        </label>
                      </div>

                      <label className="grid gap-2 text-sm">
                        <span className="font-medium">Qisqa tavsif</span>
                        <textarea
                          value={createHabitForm.description}
                          onChange={(event) =>
                            handleCreateFormChange("description", event.target.value)
                          }
                          className="min-h-24 rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
                          placeholder="Bu odat sizga nimada yordam beradi?"
                        />
                      </label>

                      <div className="grid gap-2 text-sm">
                        <span className="font-medium">Rang</span>
                        <div className="flex flex-wrap gap-3">
                          {HABIT_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => handleCreateFormChange("color", color)}
                              className="h-10 w-10 rounded-2xl border-2 transition"
                              style={{
                                backgroundColor: color,
                                borderColor:
                                  createHabitForm.color === color ? "#ffffff" : "transparent",
                                boxShadow:
                                  createHabitForm.color === color
                                    ? `0 0 0 2px ${color}`
                                    : "none",
                              }}
                              aria-label={`Rang ${color}`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-2xl"
                          onClick={() => {
                            setCreateHabitForm(DEFAULT_CREATE_HABIT_FORM);
                            setIsCreateOpen(false);
                          }}
                        >
                          Bekor qilish
                        </Button>
                        <Button
                          type="submit"
                          className="rounded-2xl"
                          disabled={isCreatingHabit}
                        >
                          {isCreatingHabit ? "Saqlanmoqda..." : "Supabase'ga saqlash"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              ) : null}

              {habits.length ? (
                <div className="grid gap-4 2xl:grid-cols-2">
                  {habits.map((habit, index) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      index={index}
                      onToggle={handleToggle}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              ) : (
                <Card className="border-dashed border-border/80 bg-surface/70 backdrop-blur-xl">
                  <CardContent className="p-10 text-center">
                    <p className="text-lg font-semibold">Hozircha Supabase&apos;da odatlar yo&apos;q.</p>
                    <p className="mt-2 text-sm text-muted-foreground">Bu akkaunt uchun hali habit yozuvlari topilmadi.</p>
                  </CardContent>
                </Card>
              )}
            </section>
          ) : null}

          {activeNav === "analytics" ? (
            <section className="space-y-6">
              <Card className="overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md">
                <CardContent className="relative p-6 sm:p-7">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(79,124,255,0.1),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(45,180,150,0.1),transparent_28%)]" />
                  <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-primary">Tahlil</p>
                      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Haftalik va oylik trend</h1>
                      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Ritmingiz qayerda kuchli, qayerda sekinlashganini alohida sahifada ko&apos;rib chiqish uchun barcha grafiklar shu yerga jamlandi.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge variant="secondary" className="rounded-full px-3 py-1.5">{weeklySuccessRate}% haftalik o&apos;rtacha</Badge>
                      <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">{averageProgress}% umumiy progress</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-primary">Tahlil</p>
                      <h3 className="mt-2 text-2xl font-semibold tracking-tight">Haftalik bajarilish grafigi</h3>
                    </div>
                    <Badge variant="secondary" className="rounded-full px-3 py-1.5">{weeklySuccessRate}% o&apos;rtacha</Badge>
                  </div>
                  <div className="mt-6">
                    <WeeklyBarChart data={weeklyPerformance} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-primary">Oylik trend</p>
                      <h3 className="mt-2 text-2xl font-semibold tracking-tight">4 haftalik trayektoriya</h3>
                    </div>
                    <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">toza ko&apos;rinish</Badge>
                  </div>
                  <div className="mt-6">
                    <TrendLineChart data={monthlyPerformance} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-primary">Mukofotlar</p>
                      <h3 className="mt-2 text-2xl font-semibold tracking-tight">Belgilar va motivatsiya</h3>
                    </div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <SparkIcon className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="mt-6 grid gap-3">
                    {badges.map((item) => (
                      <div
                        key={item.label}
                        className={cn(
                          "flex items-center gap-3 rounded-[1.4rem] border px-4 py-3 transition-all duration-300",
                          item.unlocked ? "border-primary/20 bg-primary/10" : "border-border/70 bg-secondary/65",
                        )}
                      >
                        <span className={cn("flex h-11 w-11 items-center justify-center rounded-2xl", item.unlocked ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground")}>
                          {item.unlocked ? <CheckIcon className="h-5 w-5" /> : <TrophyIcon className="h-5 w-5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        </div>
                        <Badge variant={item.unlocked ? "default" : "outline"} className="rounded-full px-3 py-1.5">
                          {item.unlocked ? "Ochildi" : "Yopiq"}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 rounded-[1.6rem] bg-secondary/65 p-5">
                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Eslatma</p>
                    <p className="mt-3 text-lg font-semibold leading-relaxed">{quote}</p>
                  </div>
                </CardContent>
              </Card>
            </section>
          ) : null}

          {activeNav === "settings" ? (
            <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-6">
                <Card className="overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md">
                  <CardContent className="relative p-6 sm:p-7">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(45,180,150,0.12),transparent_26%),radial-gradient(circle_at_bottom_left,rgba(79,124,255,0.08),transparent_28%)]" />
                    <div className="relative">
                      <p className="text-sm uppercase tracking-[0.2em] text-primary">Sozlamalar</p>
                      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tema va eslatmalar boshqaruvi</h1>
                      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Dashboard ko&apos;rinishi, gentle reminder holati va fokus rejimini shu sahifada alohida boshqarishingiz mumkin.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">{profileInitial}</span>
                        <div>
                          <p className="text-lg font-semibold">{displayName}</p>
                          <p className="text-sm text-muted-foreground">{user.email ?? "Supabase user profile"}</p>
                        </div>
                      </div>
                      <ThemeToggle theme={theme} onToggle={toggleTheme} />
                    </div>

                    <div className="mt-5 grid gap-3">
                      <PreferenceSwitch
                        label="Dark mode"
                        description={"Ko\u2019zni kamroq charchatadigan kechki ko\u2019rinish."}
                        enabled={theme === "dark"}
                        onToggle={toggleTheme}
                      />
                      <PreferenceSwitch
                        label="Smart reminders"
                        description={"Tayyor bo\u2019lgan vaqtingizga mos gentle reminder."}
                        enabled={smartReminders}
                        onToggle={() => setSmartReminders(!smartReminders)}
                      />
                      <PreferenceSwitch
                        label="Focus mode"
                        description="Keraksiz shovqinni kamaytirib, asosiy bloklarni ajratadi."
                        enabled={focusMode}
                        onToggle={() => setFocusMode(!focusMode)}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6">
                <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <BoltIcon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-lg font-semibold">Holat kartasi</p>
                        <p className="text-sm text-muted-foreground">Hozirgi dashboard rejimi qisqacha shu yerda ko&apos;rinadi.</p>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3">
                      <div className="rounded-[1.15rem] bg-secondary/65 px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Aktiv odatlar</p>
                        <p className="mt-2 text-2xl font-semibold">{habits.length} ta</p>
                      </div>
                      <div className="rounded-[1.15rem] bg-secondary/65 px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Bugungi bajarilganlar</p>
                        <p className="mt-2 text-2xl font-semibold">{completedCount} ta</p>
                      </div>
                      <div className="rounded-[1.15rem] bg-secondary/65 px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Haftalik ritm</p>
                        <p className="mt-2 text-2xl font-semibold">{weeklySuccessRate}%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/55 bg-surface/80 backdrop-blur-md">
                  <CardContent className="p-6">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Keyingi badge</p>
                    <p className="mt-2 text-2xl font-semibold">{rewardTitle}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Best streak hozircha {bestStreak} kun. Yana {Math.max(nextRewardTarget - bestStreak, 0)} kun ritmni ushlasangiz, yangi badge ochiladi.
                    </p>
                    <div className="mt-4 h-2 rounded-full bg-background/80">
                      <div className="h-2 rounded-full bg-[linear-gradient(90deg,#2db49a_0%,#4f7cff_100%)]" style={{ width: `${Math.max(rewardProgress, 8)}%` }} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}

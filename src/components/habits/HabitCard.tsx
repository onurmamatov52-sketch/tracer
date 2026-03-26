"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getDayLabel } from "@/components/dashboard/dashboard-data";
import { getTodayString } from "@/lib/utils";
import type { HabitWithLogs } from "@/types";

interface HabitCardProps {
  habit: HabitWithLogs;
  onToggle: (habitId: string, date: string, completed: boolean) => void;
  onEdit: (habit: HabitWithLogs) => void;
  onDelete: (habitId: string) => void;
  index: number;
}

function getWeeklyLogs(habit: HabitWithLogs) {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - offset));
    const dateString = date.toISOString().split("T")[0];
    const log = habit.habit_logs.find((item) => item.date === dateString);

    return {
      date: dateString,
      completed: log?.completed ?? false,
      label: getDayLabel(dateString),
    };
  });
}

export function HabitCard({
  habit,
  onToggle,
  onEdit,
  onDelete,
  index,
}: HabitCardProps) {
  const today = getTodayString();
  const weeklyLogs = getWeeklyLogs(habit);
  const weeklyCompleted = weeklyLogs.filter((day) => day.completed).length;

  return (
    <Card
      className="group overflow-hidden border-border/55 bg-surface/80 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(15,23,42,0.06)]"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: habit.color }} />
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => onToggle(habit.id, today, !habit.completedToday)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] border text-sm font-semibold shadow-sm transition-all duration-300 hover:scale-[1.03] active:scale-[0.98]"
            style={{
              backgroundColor: habit.completedToday ? habit.color : "hsl(var(--secondary))",
              borderColor: habit.completedToday ? habit.color : "hsl(var(--border))",
              color: habit.completedToday ? "#ffffff" : "hsl(var(--foreground))",
            }}
            aria-label={`${habit.title} ni bugun bajarildi deb belgilash`}
          >
            {habit.completedToday ? "OK" : habit.icon}
          </button>

          <div className="min-w-0 flex-1 space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{habit.title}</h3>
                    <Badge
                      className="rounded-full border-transparent px-3 py-1.5 text-[10px] uppercase tracking-[0.16em]"
                      style={{ backgroundColor: `${habit.color}1A`, color: habit.color }}
                    >
                      {habit.completedToday ? "yopildi" : "faol"}
                    </Badge>
                  </div>
                  <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
                    {habit.description}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl px-3 text-muted-foreground"
                    onClick={() => onEdit(habit)}
                  >
                    Tahrirlash
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(habit.id)}
                  >
                    O&apos;chirish
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-[1.25rem] border border-border/50 bg-secondary/62 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">Haftalik ritm</p>
                  <Badge variant="secondary" className="rounded-full px-3 py-1.5">
                    {weeklyCompleted}/7 kun
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{habit.completionRate}% izchillik</p>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-2">
                {weeklyLogs.map((day) => {
                  const isToday = day.date === today;

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => onToggle(habit.id, day.date, !day.completed)}
                      title={day.date}
                      className="rounded-[0.95rem] border bg-background/70 px-2 py-2.5 text-center transition-all duration-300 hover:-translate-y-0.5"
                      style={{
                        borderColor: isToday ? habit.color : "hsl(var(--border))",
                        backgroundColor: day.completed ? `${habit.color}14` : "hsl(var(--background) / 0.7)",
                      }}
                    >
                      <div
                        className="mx-auto flex h-8 w-8 items-center justify-center rounded-[0.9rem] border text-[11px] font-semibold transition-all duration-300"
                        style={{
                          backgroundColor: day.completed ? habit.color : "transparent",
                          borderColor: day.completed ? habit.color : "hsl(var(--border))",
                          color: day.completed ? "#ffffff" : "hsl(var(--muted-foreground))",
                        }}
                      >
                        {day.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 xl:grid-cols-2">
              <div className="rounded-[1.2rem] border border-border/50 bg-background/78 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Streak</p>
                    <p className="mt-2 text-3xl font-semibold" style={{ color: habit.color }}>
                      {habit.streak}
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-full px-3 py-1.5">
                    {habit.completionRate}%
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Odatning hozirgi uzluksiz seriyasi va umumiy ritmi shu yerda ko&apos;rinadi.
                </p>
              </div>

              <div className="rounded-[1.2rem] border border-border/50 bg-background/78 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Bugungi amal</p>
                <p className="mt-2 text-sm font-semibold">
                  {habit.completedToday ? "Bugungi blok yopildi." : "Bugungi progressni bitta bosish bilan yoping."}
                </p>
                <Button
                  className="mt-4 w-full rounded-[0.95rem]"
                  style={{ backgroundColor: habit.color, color: "#ffffff" }}
                  onClick={() => onToggle(habit.id, today, !habit.completedToday)}
                >
                  {habit.completedToday ? "Bekor qilish" : "Bajarildi"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

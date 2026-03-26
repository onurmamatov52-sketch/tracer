import Link from "next/link";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import type { IconComponent } from "@/components/dashboard/dashboard-icons";
import type { Theme, TrendPoint, WeeklyPoint } from "@/components/dashboard/dashboard-data";
import { MoonIcon, SunIcon } from "@/components/dashboard/dashboard-icons";

export function ProgressRing({
  value,
  label,
  caption,
}: {
  value: number;
  label: string;
  caption: string;
}) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const normalizedValue = Math.max(0, Math.min(100, value));
  const strokeOffset = circumference - (normalizedValue / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-24 w-24 -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="stroke-secondary/90"
            strokeWidth="10"
            fill="none"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="stroke-primary drop-shadow-[0_8px_18px_rgba(45,180,150,0.3)]"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            fill="none"
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-[1.35rem] font-semibold">{normalizedValue}%</p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Ritm</p>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold tracking-tight">{caption}</p>
      </div>
    </div>
  );
}

export function NavigationButton({
  label,
  description,
  icon: Icon,
  active,
  href,
  onClick,
}: {
  label: string;
  description: string;
  icon: IconComponent;
  active: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const className = cn(
    "group flex items-center gap-3 rounded-[1.35rem] border px-4 py-3 text-left transition-all duration-300",
    "hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(15,23,42,0.06)]",
    active
      ? "border-primary/18 bg-primary/10 shadow-[inset_0_0_0_1px_rgba(45,180,150,0.06)]"
      : "border-transparent bg-background/45 hover:border-border/70 hover:bg-surface/72",
  );

  const content = (
    <>
      <span
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-[1rem] transition-colors",
          active ? "bg-primary text-primary-foreground" : "bg-secondary/90 text-foreground",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-current={active ? "page" : undefined}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

export function MetricCard({
  title,
  value,
  detail,
  icon: Icon,
  accentClassName,
}: {
  title: string;
  value: string;
  detail: string;
  icon: IconComponent;
  accentClassName: string;
}) {
  return (
    <Card className="overflow-hidden border-border/60 bg-surface/80 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(15,23,42,0.06)]">
      <CardContent className="relative p-5">
        <div className={cn("absolute inset-x-0 top-0 h-1", accentClassName)} />

        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-[1.85rem] font-semibold tracking-tight">{value}</p>
            <p className="text-sm text-muted-foreground">{detail}</p>
          </div>

          <span className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-secondary text-foreground">
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function WeeklyBarChart({ data }: { data: WeeklyPoint[] }) {
  return (
    <div className="space-y-5">
      <div className="flex h-48 items-end gap-3">
        {data.map((point) => (
          <div key={point.date} className="flex flex-1 flex-col items-center gap-3">
            <div className="text-xs font-medium text-muted-foreground">
              {point.completed}/{point.total}
            </div>
            <div className="flex h-36 w-full items-end rounded-[1rem] bg-secondary/82 p-1.5">
              <div
                className="w-full rounded-[0.8rem] bg-[linear-gradient(180deg,rgba(45,180,150,0.92)_0%,rgba(80,128,255,0.82)_100%)] shadow-[0_10px_18px_rgba(45,180,150,0.18)] transition-all duration-300"
                style={{ height: `${Math.max(point.percent, 14)}%` }}
              />
            </div>
            <div className="text-xs font-medium text-muted-foreground">{point.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 rounded-[1.5rem] bg-secondary/70 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Haftalik izchillik</span>
          <span className="font-semibold text-foreground">
            {Math.round(
              data.reduce((sum, item) => sum + item.percent, 0) / Math.max(data.length, 1),
            )}
            %
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Eng kuchli kuningiz haftaning o&apos;rtasiga to&apos;g&apos;ri kelmoqda. Shu ritmni saqlab qolish foydali.
        </p>
      </div>
    </div>
  );
}

export function TrendLineChart({ data }: { data: TrendPoint[] }) {
  const width = 300;
  const height = 120;
  const values = data.map((item) => item.value);
  const maxValue = Math.max(...values, 100);
  const minValue = Math.min(...values, 0);

  const points = data
    .map((item, index) => {
      const x = 16 + (index * (width - 32)) / Math.max(data.length - 1, 1);
      const normalized = maxValue === minValue ? 0.5 : (item.value - minValue) / (maxValue - minValue);
      const y = height - 16 - normalized * (height - 32);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-4">
      <div className="rounded-[1.35rem] bg-secondary/78 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full">
          <path d={`M16 ${height - 16} L${width - 16} ${height - 16}`} className="stroke-border/80" strokeWidth="1" fill="none" />
          <path d={`M16 ${height - 60} L${width - 16} ${height - 60}`} className="stroke-border/60" strokeWidth="1" fill="none" />
          <path d={`M16 16 L${width - 16} 16`} className="stroke-border/40" strokeWidth="1" fill="none" />
          <polyline
            points={points}
            fill="none"
            stroke="url(#trendGradient)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="trendGradient" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#4f7cff" />
              <stop offset="100%" stopColor="#2db49a" />
            </linearGradient>
          </defs>
          {data.map((item, index) => {
            const x = 16 + (index * (width - 32)) / Math.max(data.length - 1, 1);
            const normalized = maxValue === minValue ? 0.5 : (item.value - minValue) / (maxValue - minValue);
            const y = height - 16 - normalized * (height - 32);

            return (
              <circle
                key={item.label}
                cx={x}
                cy={y}
                r="5.5"
                fill="hsl(var(--card))"
                stroke="#2db49a"
                strokeWidth="3"
              />
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {data.map((item) => (
          <div key={item.label} className="rounded-[1.15rem] bg-secondary/68 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{item.label}</p>
            <p className="mt-2 text-xl font-semibold">{item.value}%</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {item.completed}/{item.goal} bajarilgan
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PreferenceSwitch({
  label,
  description,
  enabled,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[1.15rem] bg-secondary/65 px-4 py-3">
      <div className="space-y-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>

      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "relative h-7 w-12 rounded-full transition-colors duration-300",
          enabled ? "bg-primary" : "bg-border",
        )}
        aria-pressed={enabled}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-300",
            enabled ? "left-6" : "left-1",
          )}
        />
      </button>
    </div>
  );
}

export function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const Icon = theme === "dark" ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex h-10 w-10 items-center justify-center rounded-[1rem] border border-border/70 bg-surface/82 text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/20 hover:text-primary"
      aria-label="Temani almashtirish"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

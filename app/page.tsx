import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const demoProgress = [
  { title: "Suv ichish", done: true },
  { title: "30 daqiqa o'qish", done: true },
  { title: "Yengil mashq", done: false },
  { title: "Erta uxlash", done: true },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 py-16 sm:px-10">
      <section className="grid w-full gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            Trasker bilan kunlik ritmni ushlang
          </div>
          <div className="space-y-5">
            <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-foreground sm:text-6xl">
              Odatlarni kuzatishning sodda, chiroyli va tushunarli usuli.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              Kunlik maqsadlar, qisqa statistikalar va bir qarashda ko&apos;rinadigan
              progress bilan odatlaringizni tartibga soling.
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link href="/register" className={buttonVariants({ size: "lg" })}>
              Boshlash
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Kirish
            </Link>
          </div>
        </div>

        <div className="rounded-[2rem] border border-border/70 bg-card/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
          <div className="rounded-[1.5rem] border border-border/60 bg-background/90 p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Bugungi ritm</p>
                <h2 className="text-2xl font-semibold">3/4 odat bajarildi</h2>
              </div>
              <div className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">
                75%
              </div>
            </div>

            <div className="space-y-3">
              {demoProgress.map(({ title, done }) => (
                <div
                  key={title}
                  className={cn(
                    "flex items-center justify-between rounded-2xl border px-4 py-3",
                    done ? "border-primary/20 bg-primary/10" : "border-border/70",
                  )}
                >
                  <span className="font-medium">{title}</span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold",
                      done
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {done ? "Bajarildi" : "Kutilmoqda"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

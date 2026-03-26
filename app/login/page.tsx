import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/LoginForm";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { hasSupabaseEnv } from "@/lib/supabase";

export default async function LoginPage() {
  if (hasSupabaseEnv) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6 py-16">
      <div className="grid w-full gap-8 lg:grid-cols-2 lg:items-center">
        <div className="space-y-4">
          <p className="text-sm font-medium text-primary">Kirish</p>
          <h1 className="text-4xl font-semibold tracking-tight">
            Hisobingizga qayting va odatlaringizni davom ettiring.
          </h1>
          <p className="max-w-xl text-muted-foreground">
            Endi kirish formasi real Supabase Auth bilan ishlaydi va muvaffaqiyatli sessionni
            dashboardgacha olib boradi.
          </p>
          {!hasSupabaseEnv ? (
            <p className="max-w-xl rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              Supabase env topilmadi. `.env.local` ni qayta yuklash uchun dev serverni restart qiling.
            </p>
          ) : null}
        </div>

        <Card className="border-border/70 bg-card/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardContent className="p-6">
            <LoginForm />

            <p className="mt-5 text-sm text-muted-foreground">
              Hisobingiz yo&apos;qmi?{" "}
              <Link href="/register" className="font-medium text-primary">
                Ro&apos;yxatdan o&apos;ting
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

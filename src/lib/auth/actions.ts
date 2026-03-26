"use server"

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { hasSupabaseEnv } from "@/lib/supabase";
import type { AuthFormState } from "@/lib/auth/state";

type HeaderAccessor = {
  get(name: string): string | null;
};

function getFieldValue(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

function getBaseUrl(headerList: HeaderAccessor) {
  const origin = headerList.get("origin");

  if (origin) {
    return origin;
  }

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? "http";

  if (!host) {
    return "http://localhost:3000";
  }

  return `${protocol}://${host}`;
}

function validateEmail(email: string) {
  return /\S+@\S+\.\S+/.test(email);
}

function getReadableAuthError(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Email yoki parol noto'g'ri.";
  }

  if (lower.includes("user already registered")) {
    return "Bu email allaqachon ro'yxatdan o'tgan.";
  }

  return message;
}

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getFieldValue(formData, "email");
  const password = getFieldValue(formData, "password");

  if (!hasSupabaseEnv) {
    return {
      error: "Supabase env sozlanmagan.",
      values: { email },
    };
  }

  if (!validateEmail(email)) {
    return {
      error: "Email formatini tekshiring.",
      values: { email },
    };
  }

  if (password.length < 6) {
    return {
      error: "Parol kamida 6 belgidan iborat bo'lishi kerak.",
      values: { email },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      error: getReadableAuthError(error.message),
      values: { email },
    };
  }

  redirect("/dashboard");
}

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = getFieldValue(formData, "name");
  const email = getFieldValue(formData, "email");
  const password = getFieldValue(formData, "password");

  if (!hasSupabaseEnv) {
    return {
      error: "Supabase env sozlanmagan.",
      values: { name, email },
    };
  }

  if (name.length < 2) {
    return {
      error: "Ism kamida 2 belgidan iborat bo'lishi kerak.",
      values: { name, email },
    };
  }

  if (!validateEmail(email)) {
    return {
      error: "Email formatini tekshiring.",
      values: { name, email },
    };
  }

  if (password.length < 6) {
    return {
      error: "Parol kamida 6 belgidan iborat bo'lishi kerak.",
      values: { name, email },
    };
  }

  const supabase = await createSupabaseServerClient();
  const headerList = await headers();
  const baseUrl = getBaseUrl(headerList);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
      },
      emailRedirectTo: `${baseUrl}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return {
      error: getReadableAuthError(error.message),
      values: { name, email },
    };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    success:
      "Tasdiqlash havolasi emailingizga yuborildi. Emailni tasdiqlagach, dashboardga o'tasiz.",
    values: { name, email },
  };
}

export async function logoutAction() {
  if (hasSupabaseEnv) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }

  redirect("/login");
}

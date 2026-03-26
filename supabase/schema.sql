-- ============================================
-- Trasker - Supabase Database Schema (to'liq moslashtirilgan)
-- Supabase SQL Editor da bajaring
-- ============================================

-- UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- JADVAL: habits
-- ============================================
CREATE TABLE IF NOT EXISTS public.habits (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  color       TEXT NOT NULL DEFAULT '#10b981',
  icon        TEXT NOT NULL DEFAULT '⭐',
  frequency   TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- JADVAL: habit_logs
-- ============================================
CREATE TABLE IF NOT EXISTS public.habit_logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habit_id   UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  completed  BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(habit_id, date)
);

-- ============================================
-- INDEKSLAR
-- ============================================
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON public.habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_id ON public.habit_logs(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON public.habit_logs(date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs(habit_id, date);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS SIYOSATLARI: habits
-- ============================================
CREATE POLICY "Foydalanuvchi o'z odatlarini ko'ra oladi" ON public.habits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Foydalanuvchi o'z odatlarini qo'sha oladi" ON public.habits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Foydalanuvchi o'z odatlarini yangilay oladi" ON public.habits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Foydalanuvchi o'z odatlarini o'chira oladi" ON public.habits FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- RLS SIYOSATLARI: habit_logs
-- ============================================
CREATE POLICY "Foydalanuvchi o'z loglarini ko'ra oladi" ON public.habit_logs FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.habits WHERE habits.id = habit_logs.habit_id AND habits.user_id = auth.uid())
);
CREATE POLICY "Foydalanuvchi o'z loglarini qo'sha oladi" ON public.habit_logs FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.habits WHERE habits.id = habit_logs.habit_id AND habits.user_id = auth.uid())
);
CREATE POLICY "Foydalanuvchi o'z loglarini yangilay oladi" ON public.habit_logs FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.habits WHERE habits.id = habit_logs.habit_id AND habits.user_id = auth.uid())
);
CREATE POLICY "Foydalanuvchi o'z loglarini o'chira oladi" ON public.habit_logs FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.habits WHERE habits.id = habit_logs.habit_id AND habits.user_id = auth.uid())
);

-- ============================================
-- FUN KSIYA: updated_at ni avto yangilash
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER habits_updated_at BEFORE UPDATE ON public.habits FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- REALTIME (Supabase Dashboard > Replication da yoqing)
-- ============================================
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.habits;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.habit_logs;

-- TAMOM! Supabase loyihangizga mos!

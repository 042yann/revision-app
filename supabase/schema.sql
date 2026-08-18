-- Schéma de base de données pour l'app Révision.
-- À exécuter une fois dans Supabase : Dashboard > SQL Editor > New query > coller > Run.
-- Chaque table est isolée par utilisateur via Row Level Security (RLS) : un
-- utilisateur ne peut jamais lire ni modifier les données d'un autre compte.

create extension if not exists "pgcrypto";

-- ─── Matières ────────────────────────────────────────────────────────────
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  created_at timestamptz not null default now()
);

-- ─── Fiches ──────────────────────────────────────────────────────────────
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Flashcards (avec l'état de répétition espacée SM-2) ────────────────
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  note_id uuid references public.notes(id) on delete set null,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now(),
  interval int not null default 0,
  repetition int not null default 0,
  ease_factor real not null default 2.5,
  due_date date not null default current_date
);

-- ─── Examens ─────────────────────────────────────────────────────────────
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  date date not null,
  created_at timestamptz not null default now()
);

-- ─── Sessions d'étude (Pomodoro) ──────────────────────────────────────────
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  date date not null,
  duration_seconds int not null,
  created_at timestamptz not null default now()
);

-- ─── Journal des révisions (pour la série de jours actifs) ───────────────
create table if not exists public.review_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date
);

-- ─── Journal d'utilisation de l'IA (quota quotidien) ─────────────────────
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  created_at timestamptz not null default now()
);

-- ─── Index (performances) ─────────────────────────────────────────────────
create index if not exists notes_subject_id_idx on public.notes(subject_id);
create index if not exists flashcards_subject_id_idx on public.flashcards(subject_id);
create index if not exists flashcards_note_id_idx on public.flashcards(note_id);
create index if not exists exams_subject_id_idx on public.exams(subject_id);
create index if not exists study_sessions_user_date_idx on public.study_sessions(user_id, date);
create index if not exists review_log_user_date_idx on public.review_log(user_id, date);
create index if not exists ai_usage_user_date_idx on public.ai_usage(user_id, date);

-- ─── Row Level Security : chacun ne voit/modifie que ses propres données ─
alter table public.subjects enable row level security;
alter table public.notes enable row level security;
alter table public.flashcards enable row level security;
alter table public.exams enable row level security;
alter table public.study_sessions enable row level security;
alter table public.review_log enable row level security;
alter table public.ai_usage enable row level security;

create policy "subjects_owner" on public.subjects for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notes_owner" on public.notes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "flashcards_owner" on public.flashcards for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "exams_owner" on public.exams for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "study_sessions_owner" on public.study_sessions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "review_log_owner" on public.review_log for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "ai_usage_owner" on public.ai_usage for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

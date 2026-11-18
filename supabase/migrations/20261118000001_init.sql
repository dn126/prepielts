-- R&W Prep — initial schema
-- Content tables (categories, lessons, questions, passages, writing_tasks, word_lists, mock_tests):
--   readable by everyone, writable only with the service_role key (npm run seed).
-- User tables (profiles, favorites, attempts, essays): only the owner can read/write (RLS).
-- Content ids are stable text slugs, so guest data (localStorage) can be moved into an account as-is.

-- ───────────────────────────── content ─────────────────────────────

create table public.categories (
  id          text primary key,
  section     text not null check (section in ('grammar', 'writing', 'reading')),
  slug        text not null,
  title       text not null,
  title_kk    text not null,
  title_ru    text not null,
  icon        text not null default 'book',
  sort_order  int  not null default 0,
  unique (section, slug)
);

create table public.lessons (
  id            text primary key,
  category_id   text not null references public.categories (id) on delete cascade,
  slug          text not null unique,
  title         text not null,
  level         text not null check (level in ('A2', 'B1', 'B2', 'C1')),
  summary_kk    text not null,
  blocks        jsonb not null check (jsonb_typeof(blocks) = 'array'),
  read_minutes  int  not null check (read_minutes between 1 and 60),
  sort_order    int  not null default 0
);
create index lessons_category_idx on public.lessons (category_id, sort_order);

create table public.passages (
  id          text primary key,
  slug        text not null unique,
  title       text not null,
  topic       text not null,
  level       text not null check (level in ('A2', 'B1', 'B2', 'C1')),
  body_md     text not null,
  word_count  int  not null check (word_count > 0),
  minutes     int  not null default 20 check (minutes > 0),
  is_mock     boolean not null default false,
  sort_order  int  not null default 0
);

create table public.questions (
  id           text primary key,
  lesson_id    text references public.lessons (id) on delete cascade,
  category_id  text references public.categories (id) on delete cascade,
  passage_id   text references public.passages (id) on delete cascade,
  type         text not null check (type in ('mcq', 'gap', 'tfng', 'ynng', 'headings', 'matching',
                                               'sentence_completion', 'summary_completion', 'short_answer')),
  prompt       text not null,
  options      jsonb check (options is null or jsonb_typeof(options) = 'array'),
  -- array of accepted answers, e.g. ["TRUE"] or ["carbon dioxide", "CO2"]
  answer       jsonb not null check (jsonb_typeof(answer) = 'array' and jsonb_array_length(answer) > 0),
  word_limit   int check (word_limit is null or word_limit between 1 and 5),
  explanation  text not null check (char_length(explanation) >= 10),
  -- reading only: { "paragraph": "C", "quote": "..." }
  evidence     jsonb,
  group_key    text,
  instructions text,
  sort_order   int not null default 0,
  -- a question belongs to exactly one lesson or one passage
  check (num_nonnulls(lesson_id, passage_id) = 1)
);
create index questions_lesson_idx   on public.questions (lesson_id, sort_order);
create index questions_category_idx on public.questions (category_id);
create index questions_passage_idx  on public.questions (passage_id, sort_order);

create table public.writing_tasks (
  id               text primary key,
  task             text not null check (task in ('task1', 'task2')),
  type             text not null check (type in ('opinion', 'discussion', 'adv_disadv', 'problem_solution', 'two_part',
                                                 'line', 'bar', 'pie', 'table', 'process', 'map', 'mixed')),
  topic            text not null,
  prompt           text not null,
  chart_data       jsonb,
  min_words        int  not null check (min_words in (150, 250)),
  guide_lesson_id  text references public.lessons (id) on delete set null,
  sort_order       int  not null default 0,
  check ((task = 'task1') = (chart_data is not null))
);

create table public.word_lists (
  id    text primary key,
  kind  text not null unique check (kind in ('linking', 'trend', 'informal', 'synonyms')),
  data  jsonb not null
);

create table public.mock_tests (
  id           text primary key,
  title        text not null,
  passage_ids  text[] not null check (cardinality(passage_ids) = 3),
  minutes      int not null default 60
);

-- ───────────────────────────── user data ─────────────────────────────

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 60),
  target_band   numeric(2, 1) check (target_band between 4 and 9 and target_band * 2 = floor(target_band * 2)),
  exam_date     date,
  ui_lang       text not null default 'kk' check (ui_lang in ('kk', 'ru')),
  a11y          jsonb not null default '{}'::jsonb check (jsonb_typeof(a11y) = 'object'),
  created_at    timestamptz not null default now()
);

create table public.favorites (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id  text not null references public.lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.attempts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind          text not null check (kind in ('lesson', 'category', 'random', 'reading', 'mock')),
  ref_id        text,
  score         int  not null check (score >= 0),
  total         int  not null check (total > 0),
  answers       jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  duration_sec  int  not null default 0 check (duration_sec >= 0),
  created_at    timestamptz not null default now(),
  check (score <= total)
);
create index attempts_user_idx on public.attempts (user_id, created_at desc);

create table public.essays (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id       text not null references public.writing_tasks (id) on delete cascade,
  text          text not null default '' check (char_length(text) <= 20000),
  word_count    int  not null default 0 check (word_count >= 0),
  duration_sec  int  not null default 0 check (duration_sec >= 0),
  checks        jsonb,
  status        text not null default 'draft' check (status in ('draft', 'checked')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index essays_user_idx on public.essays (user_id, updated_at desc);

-- ───────────────────────────── triggers & functions ─────────────────────────────

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger essays_updated_at before update on public.essays
  for each row execute function public.set_updated_at();

-- Create a profile row for every new auth user (name/lang come from sign-up metadata).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, ui_lang)
  values (
    new.id,
    left(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 60),
    case when new.raw_user_meta_data ->> 'ui_lang' = 'ru' then 'ru' else 'kk' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- "Delete account" in Profile: removes the auth user; all user rows cascade.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Random grammar questions for "Кездейсоқ тест".
create function public.random_questions(n int default 10) returns setof public.questions
language sql volatile set search_path = '' as $$
  select * from public.questions where lesson_id is not null order by random() limit least(greatest(n, 1), 40);
$$;

-- ───────────────────────────── row level security ─────────────────────────────

alter table public.categories    enable row level security;
alter table public.lessons       enable row level security;
alter table public.passages      enable row level security;
alter table public.questions     enable row level security;
alter table public.writing_tasks enable row level security;
alter table public.word_lists    enable row level security;
alter table public.mock_tests    enable row level security;
alter table public.profiles      enable row level security;
alter table public.favorites     enable row level security;
alter table public.attempts      enable row level security;
alter table public.essays        enable row level security;

-- Content: read-only for everyone (no insert/update/delete policies → only service_role can write).
create policy "content readable" on public.categories    for select to anon, authenticated using (true);
create policy "content readable" on public.lessons       for select to anon, authenticated using (true);
create policy "content readable" on public.passages      for select to anon, authenticated using (true);
create policy "content readable" on public.questions     for select to anon, authenticated using (true);
create policy "content readable" on public.writing_tasks for select to anon, authenticated using (true);
create policy "content readable" on public.word_lists    for select to anon, authenticated using (true);
create policy "content readable" on public.mock_tests    for select to anon, authenticated using (true);

-- Profiles: owner only. Rows are created by the trigger and deleted by cascade.
create policy "own profile read"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Favorites
create policy "own favorites read"   on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "own favorites insert" on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own favorites delete" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

-- Attempts (history is append-only for the user; may be cleared)
create policy "own attempts read"   on public.attempts for select to authenticated using (user_id = (select auth.uid()));
create policy "own attempts insert" on public.attempts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own attempts delete" on public.attempts for delete to authenticated using (user_id = (select auth.uid()));

-- Essays
create policy "own essays read"   on public.essays for select to authenticated using (user_id = (select auth.uid()));
create policy "own essays insert" on public.essays for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own essays update" on public.essays for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own essays delete" on public.essays for delete to authenticated using (user_id = (select auth.uid()));

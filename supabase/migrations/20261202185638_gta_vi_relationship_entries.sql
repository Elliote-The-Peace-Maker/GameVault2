begin;

-- Keep historical catalog rows and user references intact, while making GTA VI
-- the only title exposed by the existing franchise-scoped RLS policies.
update public.games
set franchise = 'other'
where franchise = 'grand-theft-auto'
  and slug <> 'grand-theft-auto-vi';

update public.games
set franchise = 'grand-theft-auto',
    is_upcoming = false,
    genre = 'Action adventure',
    description = 'State of Leonida and modern-day Vice City · 2026. Follow Jason Duval and Lucia Caminos through Grand Theft Auto VI.',
    catalog_note = 'Available now. Check Rockstar’s official page for current edition and regional availability details.'
where slug = 'grand-theft-auto-vi';

create table public.gta_vi_relationship_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  playthrough_label text not null default 'Main playthrough'
    check (char_length(playthrough_label) between 1 and 60),
  chapter_label text not null default ''
    check (char_length(chapter_label) <= 100),
  entry_type text not null check (entry_type in (
    'story-choice', 'mission-outcome', 'shared-activity', 'dialogue',
    'communication', 'time-together', 'teamwork',
    'relationship-status', 'ending-observation', 'theory'
  )),
  title text not null check (char_length(title) between 1 and 140),
  decision_note text not null default '' check (char_length(decision_note) <= 1200),
  observed_effect text not null default '' check (char_length(observed_effect) <= 1600),
  relationship_state text not null default '' check (char_length(relationship_state) <= 80),
  effect_area text not null default 'unclear' check (effect_area in (
    'dialogue', 'shared-activity', 'mission', 'trust', 'conflict',
    'availability', 'story-branch', 'ending-clue', 'no-visible-change', 'unclear'
  )),
  impact text not null default 'unclear' check (impact in (
    'positive', 'negative', 'no-visible-change', 'unclear'
  )),
  confidence text not null default 'unsure' check (confidence in (
    'directly-observed', 'repeatable', 'tentative', 'unsure'
  )),
  character_focus text not null default 'Jason & Lucia'
    check (char_length(character_focus) between 1 and 80),
  contains_spoilers boolean not null default false,
  source_url text not null default '' check (
    source_url = '' or source_url ~ '^https://[^[:space:]]+$'
  ),
  is_user_entered boolean not null default true check (is_user_entered),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gta_vi_relationship_owner_history_idx
  on public.gta_vi_relationship_entries (user_id, game_id, updated_at desc);
create index gta_vi_relationship_playthrough_idx
  on public.gta_vi_relationship_entries (user_id, playthrough_label, updated_at desc);

alter table public.gta_vi_relationship_entries enable row level security;

create policy "players read their own GTA VI relationship journal"
  on public.gta_vi_relationship_entries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "players add their own GTA VI relationship notes"
  on public.gta_vi_relationship_entries
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and is_user_entered
    and exists (
      select 1 from public.games g
      where g.id = gta_vi_relationship_entries.game_id
        and g.slug = 'grand-theft-auto-vi'
        and g.franchise = 'grand-theft-auto'
    )
  );

create policy "players update their own GTA VI relationship notes"
  on public.gta_vi_relationship_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and is_user_entered
    and exists (
      select 1 from public.games g
      where g.id = gta_vi_relationship_entries.game_id
        and g.slug = 'grand-theft-auto-vi'
        and g.franchise = 'grand-theft-auto'
    )
  );

create policy "players delete their own GTA VI relationship notes"
  on public.gta_vi_relationship_entries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.gta_vi_relationship_entries from public, anon;
grant select, insert, update, delete on public.gta_vi_relationship_entries to authenticated;

commit;

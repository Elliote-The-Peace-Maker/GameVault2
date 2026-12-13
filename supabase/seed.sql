-- Curated GameVault GTA catalog only; this seed creates no accounts or activity.
insert into public.platforms (slug, name) values
  ('ps5', 'PlayStation 5'),
  ('xbox', 'Xbox Series X|S') on conflict (slug) do update set name = excluded.name;

insert into public.games (slug, title, genre, description, supported_platforms, catalog_note, is_upcoming, franchise) values
  ('grand-theft-auto-vi', 'Grand Theft Auto VI', 'Action adventure', 'State of Leonida and modern-day Vice City · 2026. Follow Jason Duval and Lucia Caminos through a story set across Leonida, including modern-day Vice City.', array['ps5', 'xbox']::text[], 'Available now. Check Rockstar’s official page for current edition and regional availability details.', false, 'grand-theft-auto') on conflict (slug) do update set title=excluded.title, genre=excluded.genre, description=excluded.description, supported_platforms=excluded.supported_platforms, catalog_note=excluded.catalog_note, is_upcoming=excluded.is_upcoming, franchise=excluded.franchise;

insert into public.game_platforms (game_id, platform_id)
select g.id, p.id from public.games g
cross join unnest(g.supported_platforms) as platform_slugs(slug)
join public.platforms p on p.slug = platform_slugs.slug
where g.franchise = 'grand-theft-auto'
on conflict do nothing;

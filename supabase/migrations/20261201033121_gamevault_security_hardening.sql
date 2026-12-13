begin;

-- Restore open joins after the GTA catalog migration removed the safe policy.
-- A client may only create its own ordinary membership in a public, open GTA
-- community. Approval and invite-only communities use their existing trusted
-- join-request and invitation flows.
drop policy if exists "members may join public communities" on public.community_members;
drop policy if exists "members join open public communities" on public.community_members;
create policy "members join open public GTA communities"
  on public.community_members
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'member'
    and exists (
      select 1
      from public.communities c
      join public.games g on g.id = c.game_id
      where c.id = community_members.community_id
        and c.visibility = 'public'
        and c.membership_mode = 'open'
        and g.franchise = 'grand-theft-auto'
    )
  );

-- Keep moderator review permissions distinct from organization-level admin
-- permissions. This helper is private to policy evaluation, not a public RPC.
create or replace function app_private.is_vexra_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.user_roles r
    where r.user_id = auth.uid()
      and r.role = 'admin'
  );
$$;

revoke all on function app_private.is_vexra_admin() from public, anon, authenticated, service_role;
grant execute on function app_private.is_vexra_admin() to authenticated, service_role;

-- Global moderators handle platform content; only an administrator or a
-- community's own owner/moderator may manage that community.
create or replace function app_private.can_manage_community(target_community uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select auth.uid() is not null and (
    exists (
      select 1
      from public.communities c
      where c.id = target_community
        and c.owner_id = auth.uid()
    )
    or app_private.is_vexra_admin()
    or exists (
      select 1
      from public.community_members m
      where m.community_id = target_community
        and m.user_id = auth.uid()
        and m.role in ('owner', 'moderator')
    )
  );
$$;

revoke all on function app_private.can_manage_community(uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.can_manage_community(uuid) to authenticated, service_role;

-- Fix the prior join-request predicate, whose unqualified column reference
-- compared the membership table to itself and could block unrelated requests.
drop policy if exists "players request approval to join public approval communities"
  on public.community_join_requests;
drop policy if exists "players request approval to join public GTA communities"
  on public.community_join_requests;
create policy "players request approval to join public GTA communities"
  on public.community_join_requests
  for insert
  to authenticated
  with check (
    requester_id = (select auth.uid())
    and exists (
      select 1
      from public.communities c
      join public.games g on g.id = c.game_id
      where c.id = community_join_requests.community_id
        and c.visibility = 'public'
        and c.membership_mode = 'approval'
        and g.franchise = 'grand-theft-auto'
    )
    and not exists (
      select 1
      from public.community_members m
      where m.community_id = community_join_requests.community_id
        and m.user_id = (select auth.uid())
    )
  );

-- Remove legacy permissive policies that gave every global moderator access
-- to update or delete every community. Retain the steward policy with GTA-only
-- checks, and let the helper distinguish site admins from content moderators.
drop policy if exists "community owner manages" on public.communities;
drop policy if exists "community stewards manage" on public.communities;
create policy "community stewards manage"
  on public.communities
  for update
  to authenticated
  using (app_private.can_manage_community(id))
  with check (
    app_private.can_manage_community(id)
    and game_id is not null
    and exists (
      select 1
      from public.games g
      where g.id = communities.game_id
        and g.franchise = 'grand-theft-auto'
    )
  );

drop policy if exists "community owner deletes" on public.communities;
drop policy if exists "community stewards delete" on public.communities;
create policy "community stewards delete"
  on public.communities
  for delete
  to authenticated
  using (app_private.can_manage_community(id));

create or replace function public.guard_community_owner()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if new.owner_id is distinct from old.owner_id
     and not app_private.is_vexra_admin() then
    raise exception 'Only a GameVault administrator can transfer community ownership';
  end if;
  return new;
end;
$$;

-- Moderators can review member content. Only admins can read unpublished
-- catalog entries or change plans and add-ons.
drop policy if exists "published plans are public" on public.membership_plans;
create policy "published plans are public"
  on public.membership_plans
  for select
  to anon
  using (is_published);

drop policy if exists "moderators manage plans" on public.membership_plans;
drop policy if exists "admins manage plans" on public.membership_plans;
drop policy if exists "plans visible to members and admins" on public.membership_plans;
create policy "plans visible to members and admins"
  on public.membership_plans
  for select
  to authenticated
  using (is_published or (select app_private.is_vexra_admin()));
create policy "admins create plans"
  on public.membership_plans for insert to authenticated
  with check ((select app_private.is_vexra_admin()));
create policy "admins update plans"
  on public.membership_plans for update to authenticated
  using ((select app_private.is_vexra_admin()))
  with check ((select app_private.is_vexra_admin()));
create policy "admins delete plans"
  on public.membership_plans for delete to authenticated
  using ((select app_private.is_vexra_admin()));

drop policy if exists "published addons are public" on public.membership_addons;
create policy "published addons are public"
  on public.membership_addons
  for select
  to anon
  using (is_published);

drop policy if exists "moderators manage addons" on public.membership_addons;
drop policy if exists "admins manage addons" on public.membership_addons;
drop policy if exists "addons visible to members and admins" on public.membership_addons;
create policy "addons visible to members and admins"
  on public.membership_addons
  for select
  to authenticated
  using (is_published or (select app_private.is_vexra_admin()));
create policy "admins create addons"
  on public.membership_addons for insert to authenticated
  with check ((select app_private.is_vexra_admin()));
create policy "admins update addons"
  on public.membership_addons for update to authenticated
  using ((select app_private.is_vexra_admin()))
  with check ((select app_private.is_vexra_admin()));
create policy "admins delete addons"
  on public.membership_addons for delete to authenticated
  using ((select app_private.is_vexra_admin()));

commit;

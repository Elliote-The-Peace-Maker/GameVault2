# GameVault security architecture

## Current architecture

GameVault is a static HTML, CSS, and JavaScript site built with Vite. Its browser client intentionally connects to Supabase through the public Auth, Data, Storage, Realtime, and Edge Function APIs. The central client is in `js/services/supabase.js`; page modules under `js/pages/` use it for the feature-specific queries and actions. The maps page also subscribes to approved map-marker changes through Realtime.

```mermaid
flowchart LR
  Browser[GameVault browser site]
  Auth[Supabase Auth]
  Data[Supabase Data API and Postgres RLS]
  Storage[Supabase Storage policies]
  Realtime[Supabase Realtime policies]
  Functions[Supabase Edge Functions]
  OpenAI[OpenAI Responses API]
  Browser --> Auth
  Browser --> Data
  Browser --> Storage
  Browser --> Realtime
  Browser --> Functions
  Functions --> Auth
  Functions --> Data
  Functions --> Storage
  Functions --> OpenAI
```

This is intentional for a static site: browser requests go to Supabase's HTTPS APIs, not to a Postgres connection string. The Supabase URL and publishable key are public client configuration, not secrets. RLS, table grants, Storage policies, and authenticated Edge Function checks must enforce access. The service-role key and OpenAI key are server-side function secrets and must never enter Vite variables, browser bundles, GitHub Pages artifacts, or source control.

The current separation is logical within one Supabase project, not separate network-isolated services. Auth, community data, game catalog, moderation records, Storage, and Edge Functions share the managed project boundary. A database owner credential or service-role compromise could therefore affect multiple features. Keep the current managed setup for cost reasons, then separate dev/staging/production into distinct Supabase projects when the team is ready to operate them; do not create more infrastructure until there is a real need.

## Live audit

The existing Supabase project was resumed for this audit and is now `ACTIVE_HEALTHY`. Before the security migration was applied, its migration history matched the repository through `20261024194908_gta_tracker_fk_indexes`. Supabase's current checks report a warning that leaked-password protection is disabled, five authenticated `SECURITY DEFINER` RPCs, 65 RLS performance warnings involving repeated auth calls, five tables with multiple permissive policies, 32 unindexed foreign keys, and 25 indexes not yet used. The RPCs are intentional app actions; inspection found caller and participant/steward checks in their bodies, so they should not be revoked blindly. The two internal usage-limit tables have no anon/authenticated SELECT grants. No critical issue was returned in this check, but the warnings and the concrete policy findings below still need attention.

The live policies exposed three concrete issues that the applied migration addresses:

- `community owner manages` and `community owner deletes` allowed any global moderator to update or delete any community. These permissive policies also overlapped the newer steward policy. The migration removes them and limits community management to an administrator or that community's owner/moderator.
- The join-request policy compared `m.community_id` to itself because the outer column was unqualified. The migration qualifies the outer community ID so an existing membership in an unrelated community cannot block a request.
- The open-join policy enforced the ordinary `member` role and open/public access, but did not restrict the community's game franchise. The migration also requires a GTA catalog entry.

The live Storage configuration confirms `vexra-avatars` is public and `vexra-media` is private. Auth's leaked-password protection is a dashboard setting, so it is not part of the SQL migration.

## Applied security changes

The new migration `supabase/migrations/20261201033121_gamevault_security_hardening.sql`:

- Restores open joins with a policy that requires an authenticated user to join a public, open GTA community as an ordinary `member`; fixes the approval request predicate and removes moderator-wide community edit/delete access. Approval and invite-only communities remain on their existing request/invitation paths.
- Adds a private `app_private.is_vexra_admin()` helper.
- Limits community-wide administration and ownership transfer to site admins, while global moderators keep their content-review role and community owners/moderators can manage their own community.
- Restricts unpublished subscription plans and add-ons, and plan catalog edits, to site admins.

The migration was applied to the live project as `20261201033121_gamevault_security_hardening`. A read-only post-apply check confirmed the new join, community-steward, and admin-only plan/add-on policies, and confirmed the broad legacy moderator policies are gone. I did not perform authenticated-user mutations, so normal join, approval, moderator, and administrator flows still need functional verification with appropriate test accounts.

The local Edge Function source now uses an origin allow-list instead of `Access-Control-Allow-Origin: *`; those function changes have **not** been deployed. When deploying them, configure the Supabase Edge Function secret `GAMEVAULT_ALLOWED_ORIGINS` as a comma-separated list of exact origins (for example `https://elliote-the-peace-maker.github.io,http://localhost:5173,http://127.0.0.1:5173`). The code defaults only to the current GitHub Pages origin; add local origins only in a development environment or an explicitly configured development allow-list. If a configured list is malformed or empty, browser origins fail closed. CORS is only a browser boundary; it does not replace the functions' JWT and caller checks.

## Access boundaries

- **Ordinary members:** browser access is limited by the authenticated user's identity and table-specific RLS policies. Client code does not get a trusted admin role by setting profile metadata; the `user_roles` write grant is revoked from normal accounts.
- **Community stewards:** can manage their own community according to community membership. A global content moderator does not automatically gain community ownership powers.
- **Moderators:** review platform content and reports under moderator policies. Admin-only subscription configuration and ownership transfer are kept separate.
- **Administrators:** receive the admin-only operations above. Role assignment must remain a trusted, audited operation; never add a client-side role editor.
- **Edge Functions:** both functions require a valid caller and verify the user through Supabase Auth before performing privileged work. The service-role key exists only in the function runtime. `verify_jwt = true` remains enabled in `supabase/config.toml`.

## Remaining security work

1. **Functionally verify the updated permissions.** Using test accounts, confirm that a member can join an open public GTA community, request access to an approval community, cannot self-assign roles, that community moderators can manage only their own community, that global moderators cannot administer communities or plan catalogs, and that admins can perform the intended site-wide actions.
2. **Enable leaked-password protection.** Supabase reports this Auth protection is disabled. Enable it in Auth password settings after considering the impact on sign-up/password changes.
3. **Set environment values.** Add the two public `VITE_` values as GitHub Actions variables and add the exact function origin list through Supabase Edge Function secrets. Keep service-role, OpenAI, OAuth, and any future payment credentials in Supabase's server-side secret store only.
4. **Resolve avatar privacy semantics.** `vexra-avatars` is a public Storage bucket, and the current privacy page does not offer an avatar visibility control. If a profile query hides `avatar_url`, that does not revoke access to a public object URL someone already knows. Either define avatars as always public or migrate to private storage and authorized/signed URLs; do not claim hidden avatars are private until that is done.
5. **Set admin account protections.** Require MFA for dashboard/project administrators and privileged site-admin accounts, review MFA enrollment and recovery, and keep at least two trusted project owners. Site-level moderator MFA enforcement is not implemented in the client schema today.
6. **Set operational recovery.** Confirm the plan's backup retention, enable point-in-time recovery only if the value justifies its cost, define an owner for restore drills, and document the recovery target. The repository does not prove that dashboard backups, alerting, or restore tests are configured.
7. **Review hosting headers.** GitHub Pages does not provide the same configurable response-header controls as an application server. Before adding Content Security Policy or other headers, inventory all image, font, OAuth, and embed origins so the policy does not break existing pages. Prefer a host-level header configuration if the site moves to a host that supports it.
8. **Keep environments distinct.** For local development, use a separate local/dev Supabase project and `.env`; production GitHub Pages should use only production URL/publishable-key variables. Never point a development build at production data. A separate staging project is the next step before public launch, but is intentionally not created here.

## Current limits

- There is no PHP server or custom application server in this project.
- Supabase's Postgres API is reachable over its managed HTTPS endpoint by design; the frontend does not contain a direct database password. Whether direct Postgres connections are network-restricted must be checked in the Supabase dashboard.
- The local GitHub Pages workflow accepts publishable client configuration, but the variables may not yet be set in repository settings.
- The reviewed Supabase migration was applied. The Edge Function changes, GitHub Pages workflow changes, and security documentation remain local; the website itself was not published. No other remote schema changes, secret changes, or backup settings were made.

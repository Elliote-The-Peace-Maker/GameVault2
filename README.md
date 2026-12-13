# GameVault

GameVault is an independent, multi-page community prototype for Grand Theft Auto VI players. It is built with plain HTML, CSS, and JavaScript, with Vite for local development and Supabase as an optional backend. Its community features focus on GTA VI, Leonida, and player-created notes. It is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.

## Run locally

Requires Node.js 20.19 or newer.

```powershell
npm install
Copy-Item .env.example .env
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` using the values from your Supabase project settings. These browser-safe values are not service-role secrets. Keep service-role keys, database passwords, OAuth client secrets, and payment credentials in trusted server-side secrets only.

```powershell
npm run dev
```

Use `npm run build` to produce a production build in `dist/`. The HTML pages are separate URLs; open `/pages/home.html` for the community feed during local development.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` builds the Vite site and deploys `dist/` whenever a commit reaches `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow builds for the repository path `/GameVault2/`, so the project site is served at `https://elliote-the-peace-maker.github.io/GameVault2/` after its first successful deployment.

For the GitHub Pages build, add the repository Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables → Actions → Variables**. These are browser-visible settings by design; never use a service-role key or database password here. If the variables are missing, the site builds in backend-not-configured mode.

## Supabase

The versioned schema is in `supabase/migrations/`, catalog seed data is in `supabase/seed.sql`, and permission checks are in `supabase/tests/rls.sql`. The GTA VI relationship journal is introduced by `supabase/migrations/20261202185638_gta_vi_relationship_entries.sql`; apply it to Supabase before using that feature. It keeps older catalog rows in the database for referential integrity, but marks them outside the active GTA franchise catalog. Review migrations and the target project before applying them. Configure Auth providers and redirect URLs in the Supabase dashboard. Do not put secrets in browser code or commit `.env` files.

Profiles, communities, messaging, media, notifications, libraries, and other account features require a correctly configured Supabase project and appropriate policies. If configuration is missing, the interface should show the backend-not-configured state instead of presenting sample activity as real.

See [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) for the current trust boundaries, security findings, migration notes, and production setup checklist.

See [LAUNCH_READINESS.md](LAUNCH_READINESS.md) for the current public-launch blockers and staged rollout plan.

## Current feature limits

- GTA VI is the only game in the visible catalog, direct game route, game search, map room, and related feature filters. Older source assets and database references are retained locally for historical referential integrity, but are not part of the active product.
- The relationship journal supports private, user-entered observations, confidence labels, spoiler handling, playthrough comparisons, edit/delete, and JSON export. It cannot access save data or verify hidden relationship mechanics.
- GameVault content and features are free. Account sign-in protects private data and interactive actions; no paid plan is required. `/pages/subscriptions.html` is retained as a compatibility URL and now shows free-access rules and optional affiliate links.
- Affiliate destinations are configured in `data/affiliate-links.json`. It intentionally starts empty because GameVault has not supplied approved affiliate tracking URLs. Add only URLs issued by an approved partner program; entries must set `enabled` to `true` and use HTTPS. The interface displays a disclosure and marks links `sponsored` and `nofollow`.

Example entry (replace the `.example` URL with the actual URL supplied by your affiliate program):

```json
[
  {
    "id": "partner-offer-id",
    "enabled": true,
    "category": "Gaming accessories",
    "title": "Partner offer title",
    "description": "A short, accurate description of the offer.",
    "url": "https://replace-with-approved-tracking-url.example/offer",
    "action": "Visit partner"
  }
]
```
- Maps are GTA VI community references and do not connect to an official Rockstar live map or game service.
- External platform sign-in requires those providers to be configured in Supabase Auth.

## Game artwork and asset rights

Image paths and source records for the GTA catalog are listed in `data/game-image-assets.json`. Game screenshots and GTA artwork in this repository are included for this prototype with written permission still pending. They are not cleared for commercial use or redistribution. Replace them with licensed or original artwork, or obtain the required permissions, before public promotion or launch. Rockstar and Take-Two trademarks and copyrights remain with their respective owners.

The original GameVault player-avatar illustrations are fictional GTA-world-inspired roles; they do not depict official game characters or real user accounts.

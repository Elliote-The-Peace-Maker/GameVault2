# GameVault launch readiness

**Reviewed:** 7 December 2026

**Decision:** Not ready for public launch yet. Keep working locally and prepare a small public beta after the launch gates below are cleared.

## Current facts

- Rockstar's official site says Grand Theft Auto VI launched worldwide on 19 November 2026 for PlayStation 5 and Xbox Series X|S. GameVault should be presented as a post-launch fan community now, not as a pre-release countdown.
- Rockstar's Newswire is still publishing GTA Online updates. I found no official date for a separate GTA VI Online launch, so GameVault should not promise one or claim access to Rockstar services.
- The local Vite production build succeeds. `npm audit --omit=dev` reports zero production dependency vulnerabilities.
- The GitHub repository is public. Its configured project Pages URL currently returns GitHub's 404 page; the GitHub Pages API does not report an active Pages site. The local deployment workflow has not been committed/pushed in its current state.
- Local Supabase URL and publishable-key settings are present in the ignored `.env`; the file is not tracked. This does not confirm that the required GitHub Actions variables are configured.
- The local working tree contains a large set of uncommitted changes. `output/` and `tmp/` contain local report and screenshot artifacts; `.gitignore` now keeps those out of future commits.
- The active GTA VI cover entry is marked `pending-written-permission`. The supplied map archive has no documented rights record. Rockstar's own fan-material guidance describes a narrow allowance for occasional non-commercial fan use and says promotional/commercial use is outside that guidance. Get written permission or replace these files with original/licensed assets before using them in a public or affiliate-supported release.
- The affiliate configuration is intentionally empty. Do not add partner cards until the approved affiliate tracking URLs and any program disclosure terms are available.

## Must clear before public launch

1. **Rights and branding:** document permission for every Rockstar image or map asset that will be hosted; otherwise remove it from the public build and use original or properly licensed art. Keep the independent fan-site disclaimer visible. Avoid Rockstar logos, endorsement claims, or private-service integrations.
2. **Public deployment:** select **GitHub Actions** under repository **Settings → Pages → Build and deployment**, confirm the Pages workflow is on the default branch, configure only the Supabase URL and publishable key as GitHub Actions variables, then verify the Pages URL and every direct route after deployment.
3. **Privacy and support:** publish a real privacy notice and terms that match the actual Supabase Auth, database, storage, and third-party map behavior. Supply a support/moderation contact and an account/data request process. The help page currently says the support contact is not configured.
4. **Backend verification:** use a separate staging Supabase project before testing against production. Verify signup, email verification, login, password reset, profile privacy, posts/reports, media upload, private messages, account deletion, and that one user cannot read or modify another user's private data. Apply and review migrations in order; do not put service-role credentials in browser or Pages configuration.
5. **Community operations:** assign trained moderators, test report handling and account sanctions, set spoiler and user-media rules, and define who responds to safety reports. Do not launch user uploads without storage limits and a practical moderation response process.
6. **Release review:** review the exact commit and build artifact; confirm no `.env`, temp files, unlicensed assets, sample users, test data, or secrets are included. Check mobile navigation, keyboard access, direct links, and sign-in return paths.

## Low-cost rollout

1. Clear the rights, contact, privacy/terms, and staging checks above.
2. Deploy a small invite-only beta through the existing GitHub Pages workflow and Supabase project settings; do not add paid infrastructure until usage requires it.
3. Watch errors, moderation volume, and Supabase usage during the beta. Keep a tested database export/restore procedure.
4. Add only user-provided, approved affiliate URLs. Disclose commissions beside the links and keep all GameVault access free.
5. Expand promotion when the beta's account, moderation, and recovery flows work reliably.

## Sources checked

- [Rockstar Games — Grand Theft Auto VI: Out Now](https://www.rockstargames.com/VI/out-now)
- [Rockstar Games Newswire — GTA VI and GTA Online updates](https://www.rockstargames.com/newswire?tag=vi)
- [Rockstar Support — Policy on posting copyrighted Rockstar Games material](https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz/policy-on-posting-copyrighted-rockstar-games-material)
- [Jean Ropke GTAVIMap — About, data, and source-code terms](https://jeanropke.github.io/GTAVIMap/)

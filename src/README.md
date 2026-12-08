# JustIn Sports — Module 3 & Module 4 patch

This patch is prepared for the repository:
`zhenwei0921/justin-sports-community`

Target branch inspected: `main`

## Files changed

1. `src/routes/arena.tsx`
   - Community-created club/academy cards now reuse the official merchant card classes (`club-tile merchant-card`) and the same `tile-content` structure.
   - Keeps the community club's existing cover/logo image source, route, region and `ClubLevelBadge`.

2. `src/lib/hosted-events.functions.ts`
   - Selects the `members_only` flag for published hosted events.
   - Explicitly filters members-only events out of `listHostedEvents`, which is the public hosted-event feed.

## Manual installation

### Option A — apply the patch locally (recommended)

1. Download and extract this ZIP.
2. In the root folder of your cloned repository, open a terminal.
3. Run:

   `git apply module3-module4.patch`

4. Review the changes:

   `git diff`

5. Run the project checks:

   `npm run lint`

   `npm test`

   `npm run build`

6. If checks pass, commit and push:

   `git add src/routes/arena.tsx src/lib/hosted-events.functions.ts`

   `git commit -m "Align Arena club cards and protect members-only events"`

   `git push`

### Option B — edit directly on GitHub

Open each file in GitHub, click the pencil icon, and make the corresponding replacement shown in `module3-module4.patch`. Commit the changes to a branch first, then create a Pull Request.

## Important scope note

This is a focused code patch, not a complete redesign or a database migration. It prevents members-only rows from being included in the public `listHostedEvents` feed and keeps the existing authenticated `listClubEvents` permission checks intact.

Before deployment, verify the database's Row Level Security (RLS) policies for `hosted_events`, and confirm that every public Arena / merchant event surface uses the intended public feed. This patch alone does not prove those database policies or all downstream pages are secure.

## Source snapshot

The patch was prepared from the repository's `main` branch files fetched on 2026-12-09. If the files have changed since then, `git apply` may report a conflict; do not force-apply it. Re-fetch the latest files and reconcile the changes.

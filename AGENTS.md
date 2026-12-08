<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application structure
- Keep Details album additions and removal overrides in dedicated profile-album records, separate from posts; editing an album must never publish or mutate existing posts.
- Keep archived posts owner-readable but excluded from public reads and media signing; private archive fetches must authorize the requested personal or managed profile.
- Keep illustrative posts immutable in a browser-safe seed module and apply server-authorized overrides for explicit management actions; existing content remains unchanged until its owner acts.
- Keep Lin Yu AI in a single user-keyed root chat provider and server-authorized cloud history, independent of managed identities; this synchronizes popup/Inbox without sharing private conversations.
- Use AI Elements with the gateway Responses SDK and authenticated streaming routes; persist terminal access blocks and require explicit team-enquiry submission so AI cannot forge management contact.
- Keep account validation browser-safe, account persistence in authenticated server functions, and a single root session provider; private preferences stay separate from public profile fields and managed identities are server-authorized.
- Keep direct conversations and action notifications behind participant/recipient RLS and authenticated server functions; managed chat identities require verified admin ownership, and read-state writes use authorized database functions to prevent sender spoofing or receipt tampering.
- Use server-issued direct-message IDs and timestamps, mark only displayed incoming message IDs read, and scope unread counts to the active identity; this prevents forged ordering, premature receipts and cross-identity badge leakage.
- Keep editable managed display profiles separate from personal accounts; authenticated owner/admin RLS protects edits and identity-scoped avatar paths, while public reads never expose ownership or private preferences.
- Member media uses a private bucket and public avatar references permit only displayed avatars to receive signed read URLs; never make all member uploads public to bypass workspace privacy settings.
- Public member profile leaves load only display fields through a public server function; keep private preferences and onboarding data out of public page responses, and retain illustrative profiles separately.
- Keep Phase 2 offers, checkout and Arena draft validation in a browser-safe shared module; test orders and device-only event previews must not grant bookings, VIP benefits or authenticated publishing before Phase 4.
- Keep expanded sports and merchant discovery in the browser-safe shared catalogue and resolve sports through the dynamic sports leaf route; this keeps new sports available without duplicating page bodies.
- Keep sports content in a browser-safe shared club catalogue and render each sport through its own leaf route; this keeps navigation and programme data consistent.
- Social, club and forum rows carry an identity key (follower/actor/member/sender/author) authorized by can_use_chat_identity; this keeps personal and managed identities on one account as separate users that can notify each other.
- Share the sports header and footer in the root layout around the outlet; this keeps every community page part of the same website.
- Express the sports visual system with semantic tokens and reusable classes in the global stylesheet; this keeps the brand consistent across screen sizes.

- Keep Community preferences, filtering and media previews browser-safe with explicit device-only state until Phase 4; no simulated AI or public publishing is allowed.
- Share social post cards and device follow state across Community and member profiles; merchant authors must resolve to merchant profiles and commerce tags to the existing checkout details.
- Use un-nested member About and Community video routes so the existing content parents cannot hide albums or video viewing.
- Keep member Feed, Event, Clubs and Entertainment views within the profile, with About/Album on its separate leaf and Music scoped to its artist; this preserves the phased profile navigation without pretending messages are available.
- AI activity recommendations run in an authenticated server function that reads the member's own saved preferences and keeps only real catalogue event IDs; this stops the model inventing activities.
- Club group chat is members-only via RLS (is_club_member) with server-set message IDs/timestamps; club IDs are validated against the shared catalogue so chats cannot attach to unknown clubs.
- Member-created clubs use namespaced cloud IDs and the existing merchant leaf page; public loaders return display fields while community actions remain authenticated and owner-authorized.
- Dedicated community leaves share ClubChat and link back to merchant profiles; Inbox and merchant community actions point to them so conversations have stable standalone URLs.
- Forum photos use owner-and-club-scoped private storage paths validated in the server and database; sign referenced images only through authenticated forum reads to preserve membership privacy.
- Derive JustIn Sports Clubs/Academies tabs and /manage from catalogue official entities; /manage needs the justin-sports identity and reuses authorized post management.

- Hide managed catalogue items via admin visibility records and hosted events via an owner-set published flag; seed data stays immutable.
- Group chats are created/administered only via security-definer DB functions (roles per member key) and read/sent via member-key-scoped server functions; per-member read markers drive group and club unread counts.
- Only managed-page photos referenced by page profiles are publicly signable; the shared people resolver applies page edits site-wide. Send as reuses the thread for the chosen identity, never changing participants.
- Enforce profile-list privacy and club guest browsing in DB functions; follow rows stay non-public.
- Notifications come only from DB triggers; Inbox deep-link routing lives in notification-links (unforgeable, testable).

- Day 9 rules: see src/lib/AGENTS.md.
- Public reads of profile details, list privacy and catalogue visibility go through display-only DB functions, and album/product photos are signed server-side after an owner-folder check; open table or storage read policies would expose ownership and private files.

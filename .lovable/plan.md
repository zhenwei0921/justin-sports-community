# Phase 4 — Real accounts, communities and management

Use the latest uploaded Phase 4 brief as the source of truth. Keep the current JustIn Sports design, logo, English/中文 switch and existing Lin Yu content. This replaces the earlier, shorter Phase 4 outline; Phases 1–3 remain intact.

## 1. Accounts and first-time setup
- Enable Google and email/password registration and sign-in, retaining email confirmation and adding password recovery.
- Home “Join Us Now” and the header “Find Your Community” open account creation; add a separate “Sign In” entry.
- Visitors may browse Community, Arena, Store, profiles and public content without interruption. Follow, like, comment, share, save, message, publish and host actions prompt sign-in and preserve the intended action/destination.
- After authentication, collect name, avatar and editable account label: user, coach, athlete, club, academy, sports venue or merchant. Then collect sports interests, preferred content, location, skill levels and availability.
- Signed-in navigation shows My Profile, Inbox with unread indicators and Sign Out. Remove all Join Us Now modules for signed-in members.

## 2. Shared profiles, publishing and ownership
- Replace device-only member publishing and social actions with shared account-owned content. Existing browser drafts must not silently become published posts or grant membership.
- Keep avatars, names, labels, bio, location and authored posts/events/products consistent wherever they appear. Selecting one's own name or avatar opens the editable My Profile view.
- Add Edit Profile, Saved and Album. Own profiles never show a Message button.
- Move About into a Details button between the bio and statistics; arrange Details as cover → content → album. Only authorized owners see Edit.
- Provide editable detail templates: athlete/member biography and experience; coach qualifications; club/merchant photos, hours, location, facilities, layout, schedules and price information. Albums in Details and the profile Album tab share the same collection.
- Move Music into Entertainment while preserving Lin Yu's two songs, credits and current listening links.
- Following, Followers, Sessions and Clubs open lists with configurable public/member-only/private visibility. Posts remains a number only. Session lists distinguish Host, Activity, Class and Tournament; sample counts are not fabricated attendance records.
- Preserve the 20-photo post limit, text-to-image covers, short videos, music and commerce tags. Uploaded media is shared safely rather than stored only on the device.

## 3. Arena, merchants and club communities
- Add Create a Club beside Host an Event. Signed-in members can create a club/academy and receive ownership of its merchant page.
- Publish events and club/academy records to the shared catalogue, so Arena, Community and profiles display the same content. Store and merchant products/programmes also read shared managed content; checkout remains a demonstration without payment or guaranteed booking.
- Give merchant pages Feed and Message; replace Group Chat with Our Community. Only club/academy labels can enable a club community.
- Our Community opens a community page with Forum, Members and Group Chat. Non-members see Join Our Club; managers choose immediate joining or approval.
- Managers choose whether non-members can see Forum and Members. Group Chat is accessible only to approved members. Enforce the same visibility rules on the saved data, not just the screen.
- Managers and delegated community admins can administer the community, announcements and membership. Joined communities appear in Inbox automatically.

## 4. Inbox, messaging and notifications
- Build Inbox with Message, Notification and My Community tabs. Pin the user's Lin Yu AI conversation at the top of Message.
- Support private direct chats and member-created group chats, conversation lists with avatars/latest messages, left/right message bubbles, unread counts and read-on-open behavior. Profile Message buttons open the same existing conversation, not duplicate rooms.
- Notifications show follows, likes, comments, shares, saves and community joins, linking to the relevant author/content. Keep message unread indicators and community messages separate from the action-notification list.
- My Community lists managed/admin communities first, followed by ordinary memberships.
- Owners of multiple merchant pages can filter Inbox by those pages; messages and notifications for owned pages reach their authorized manager.

## 5. Zhen Wei, JustIn Sports and Lin Yu identities
- Assign administrator access to **zhenwei0921@gmail.com** only after the account's email is verified—both for an existing account and upon later confirmation.
- That account receives a header identity switch for Zhen Wei, JustIn Sports and Lin Yu. Each identity has its own profile and actor context; permissions are validated for every operation.
- Zhen Wei and Lin Yu have ordinary member capabilities. JustIn Sports alone is the site-management identity. Preserve Lin Yu's existing profile, posts, photos, albums, songs and brand material; attach ownership without replacing them.
- Assign existing sample clubs, academies, users, activities, tournaments, classes, programmes, products and posts to JustIn Sports, except Lin Yu and her content.
- Authorized JustIn Sports management can edit owned profiles/content and list, unlist or remove content. Changes are reflected for all visitors; management has an audit trail.
- Add public Clubs/Academies sub-tabs for JustIn Sports' owned entities and a private Manage view organized by content type.
- JustIn Sports Inbox supports entity filters and an Enquiries tab, routing owned-page messages, notifications and communities to management without exposing another member's private chats.

## 6. Lin Yu AI and recommendations
- **Resolved chat choice:** each member has one continuous, private, cloud-saved conversation. The bottom-right Lin Yu avatar popup and pinned Inbox chat show exactly that member's same history. No multiple-topic sidebar or new-thread reset.
- Keep the AI assistant separate from Lin Yu's member identity and personal Inbox.
- Answer in the user's language using current site profiles, posts, clubs, academies, products and events; use interests, skill, location and availability for relevant recommendations. Display usable links/cards, not search code or internal reasoning.
- Partnership or special questions offer a JustIn Sports chat link and a Request Contact button. Request Contact opens an enquiry form; submission creates a management enquiry and acknowledges receipt without promising an unconfirmed reply time.
- Provide an activity/group recommendation form and connect ranking/filtering across Community, Arena, Store and profiles. Other content remains discoverable; no invented activities, availability or membership benefits.
- Show clear loading, empty and service-error states. AI usage requires available workspace AI credits; errors must not be presented as successful assistant answers.

## Technical implementation
- Use Lovable Cloud for durable public catalogue, profiles, identity ownership, roles, content, social actions, attendance, memberships, messages, notifications, enquiries and private AI history.
- Keep roles separate from editable profile labels. Verified-email administrator assignment and identity switching are server-authorized; possessing a club label does not grant authority over another club.
- Apply explicit table grants, row-level policies and handler authorization. Protect private screens while keeping public content routes shareable. Never expose registration contact details as public profile data.
- Retain stable existing sample IDs and media references while moving catalogue ownership to Cloud. Use one shared source of truth rather than duplicating member and merchant records per screen.
- Use authorized storage paths, file-type/size validation and ownership policies for uploads. Public profile/post media and private chat data have separate access rules; private records never rely on public bucket privacy.
- Use server-side AI Gateway calls with streaming responses and saved completed messages. Verify conversation ownership before loading or sending; synchronize popup and Inbox without duplicate submissions.
- Keep shared schemas and catalogue adapters browser-safe; update existing architecture rules as device-only behavior is replaced. Give every new content page its own JustIn Sports page metadata.

## Acceptance checks
- Test each permission and business rule with concrete values, including 20 photos, verified admin email, three permitted identities, sample ownership exceptions and member-only group chat.
- Exercise a real member's registration/confirmation, onboarding, avatar upload, editing, post publication, social actions, event/club creation and saved content; reload and verify shared results.
- Exercise two accounts for direct messages/read counts and negative privacy checks, plus club approval, delegation and forum visibility.
- Verify all three management identities, management changes reflected publicly, owned-page Inbox filtering and enquiries.
- Send a real Lin Yu AI message and follow-up, reload, and confirm the same private history appears in popup and Inbox. Confirm another account cannot read it.
- Verify recommendation links, loading/error handling, EN/中文 and desktop/mobile layouts; run relevant tests and resolve preview errors before calling Phase 4 complete.

**Unchanged limitations:** checkout and live maps remain demonstrations. Lin Yu's songs still require supplied audio files for direct in-site playback; the existing Mureka listening links remain available. Group chat is no longer a placeholder because the latest brief explicitly requests it.
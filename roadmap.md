# Website roadmap

## Day 28 — Reels 10 details
- [x] Player controls, sound session, speed lock, quick comments, authorized report entry and entity links added.
- [x] Typecheck and 7 tests passed; phone browser verified drag bubble, sound reload, 2x lock/reset, report form and landscape clear/wake.
- [ ] Live comment/report delivery, a separate music soundtrack and follow/profile links have not been exercised; no test messages were published.


## Day 14 (5-credit cap)
- [x] City picker scrolls by touch/wheel inside publish dialogs (post, event, club, profile).
- [x] Member-created club authors link to their club page; page owners publish as the page from its own page without switching identity.
- [x] Page owners (JustIn Sports official pages and any member-created club owner) get post edit/archive/delete on their page under any identity; ownership rule tested.
- [x] Clean splash (no home bar) in all sizes on a fixed black backdrop; website sport pages show the JustIn sport wordmark (App mode keeps the text label).
- [ ] Not checked signed-in on a phone: editing a page post under another identity, publishing from a club page, picker scrolling inside each dialog.

## Day 13 (5-credit cap)
- [x] Club Events: swipeable 4-week calendar strip with activity dots, Happening now banner, countdown labels, folded Past events (rules tested).
- [x] Event drawer: host avatar, copy address, directions, photos from the event, ended state; edit/delete kept.
- [x] Library: All / Event photos / Announcements, grouped by month, real Feed photos only.
- [x] Full-screen viewer everywhere: swipe left/right, swipe down to close, double-tap zoom, author/date, save and share.
- [ ] Not checked signed-in on a phone: calendar strip, drawer buttons, library filters, viewer gestures.
- [ ] Not built: attendee avatars (no real sign-up records until the Day 18 event page), videos in Library (Feed posts carry photos only), manual tagging of a post to an event.

## Day 9 (5-credit cap)
- [x] Unified public merchant profiles with populated tabs and Details/About/independent Album; no public Members list (checked on phone size).
- [x] Per-sport levels synchronized with Edit Profile (Professional / Coach option present; sync rule tested).
- [x] Member-created club logo/cover and owner edit form (form opens for the owner; a real upload was not submitted).
- [ ] Not browser-checked: saving a club logo/cover, publishing a post/event/product as an owned club, saving Details.

## Day 8 (App foundation & installable home-screen experience)
- [x] Mobile/standalone mode opens Community, with the supplied JustIn splash fading into the app; desktop header Smartphone control opens a phone-width App view and Back to website restores the site.
- [x] Installable manifest, existing app icons, multi-size iOS startup images, standalone display, safe-area spacing; no offline service worker added.
- [x] Persistent Home / Arena / Create / Inbox / Me bottom navigation, live profile avatar and identity-scoped unread badge; Lin Yu chat control sits above the bar.
- [x] Central Create sheet reuses the real Create Post / Host Event / Create Club / List Product forms; all four verified signed-in without submitting new content.
- [x] Community adds Store and compact mobile filters; Arena defaults to Activity, exposes Sport / Club / Academy / Activity / Tournament / Class / Programme / Venue, and provides Map / AI pick / Filter controls with the map hidden initially in App mode.
- [x] Mobile and desktop browser checks, four signed-in creation dialogs, typecheck and 21 relevant tests passed; no runtime page errors observed.
- [ ] Web-only sport wordmark replacement remains the conditional bonus deferred to Day 14 to respect the 4-credit cap.
- [x] Day 6 — discovery & global locations
  - [x] Worldwide location library (area → country → city, EN/中文, aliases, legacy Malaysian regions) and searchable picker in Arena filter. Verified on mobile: "PJ" → Selangor filters cards; 6 tests passed.
  - [x] Arena map view (show/hide) with pins and fly-to on location change; verified 10 pins on mobile.
  - [x] Profile setup uses the worldwide home-location picker alongside sports, levels and interests.
  - [x] Community Nearby uses the worldwide picker (city or whole country); interest/popular/latest sorting kept.
- [x] JustIn Sports profile: public Clubs (4) and Academies (2) tabs; private Manage Console (Clubs & Academies, Arena Events, Content with edit/archive/delete and restore). Verified signed-in navigation, visitor has no Manage button and /manage requires sign-in.
- [x] Restore button on archived posts, permanent-delete confirmation, and Details album photo captions (album-only, not published). Verified signed-in on mobile; 8 profile management tests passed.
- [x] Details album add/remove (separate from posts), post settings (edit caption, save, archive/restore, delete) and profile More with Archive and Saved. Signed-in archive → Archive view → restore, Saved view and album add/remove after reload verified; 96 tests passed. Lin Yu posts were not modified.
- [x] Inbox opens a dedicated club community page; the community name links to its merchant page, merchant Our Community opens group chat, and Forum supports secure photos with enlarged viewing. Verified signed-in navigation, photo upload/read-back after reload, enlargement, mobile layout and visitor gate; 17 relevant tests passed. Independent-account photo privacy checks remain with Phase 4 testing.
- [x] Phase 1: homepage actions, sport carousel, About Us, Lin Yu framing and bilingual sport pages; navigation and mobile layout verified.
- [x] Phase 2: follow attached markdown for merchant offers/membership, demo checkout, group-chat placeholder and Arena cross-filters/activity hosting (device-only preview until Phase 4 login).
- [x] Phase 3: revised two-column Community with Explore/Following/Nearby, interest filters, multimedia device previews, interactions and commerce tags; member tabs, About albums and bilingual Store. Verified 20-photo/text/video/music previews, playback, persistent follow/likes/saves/comments, commerce details, test checkout and desktop/mobile EN/中文; 46 tests passed.
- [ ] Phase 4 — latest uploaded brief: preserve design and Lin Yu content; implement and verify the following real account features.
  - [ ] Google/email accounts, confirmation/reset, action sign-in prompts and session-aware navigation. Preview restored; visitor publishing prompts and authenticated profile flow verified. Email confirmation, recovery and social-login journeys remain to verify.
  - [x] Cloud profiles/onboarding, secure avatars, interests/skills/location and consistent identity display. Personal and managed identity profile saving/public display/refresh verified; managed identity editing hardened with explicit server-side admin+owner checks and avatar existence verification; public avatar signed reads verified for visitors.
  - [ ] Cloud posts/media, follows/likes/comments/shares/saves and Saved/Album/Details/Entertainment updates.
  - [ ] Cloud Arena/Store/merchant content, create club/academy and owner editing.
    - [x] Member club/academy creation form, public merchant pages, Arena discovery and Inbox community listing. Signed-in creation, automatic owner membership/Manage tab, chat save/reload, public-page privacy and mobile Inbox verified; 85 tests passed. Owner editing, delegated admins and two-account approval testing remain.
  - [ ] Verified administrator assignment; three identities; sample ownership and management controls.
  - [ ] Direct/group messages, read counts, notifications and entity-filtered Inbox.
    - [x] Private direct chats hardened and verified: member → JustIn Sports send/reply, reload persistence, both read receipts, nonparticipant Lin Yu isolation, visitor sign-in gate and mobile back navigation. Message IDs/timestamps are server-issued; unread badges are active-identity scoped and action notifications open the related post/profile. 64 tests passed. This used personal/managed identities on the authorized account, not two independent accounts.
    - [ ] Remaining messaging: verify two independent accounts, notification action flow, avatars, group chats and owned-entity/community filters.
  - [ ] Club communities, joining/approval, forum/member privacy and delegated administration.
  - [ ] One private continuous Lin Yu AI conversation per user, popup/Inbox synchronization, site links and management enquiries.
    - [x] Restore Inbox preview and verify Lin Yu AI live site answers, follow-up context, explicit team enquiry delivery and notification creation, popup/page history synchronization, reload restoration and mobile layout. Fixed assistant message IDs so later replies persist; 71 tests passed.
    - [ ] AI remaining: fenced conversation leases, explicit authorized access-block recovery, failed-turn state, independent-account privacy verification and cross-device refresh synchronization. One earlier failed reply was not saved before the message-ID fix.
  - [x] AI activity recommendations on My Profile (from saved sports, levels, location, availability; only real catalogue events, rule-based fallback). Group recommendations and discovery-page sorting remain.
  - [ ] Authenticated end-to-end checks, privacy/permission tests and desktop/mobile verification.
- [x] Add Music beside Album on Lin Yu's community profile with her two featured songs, original covers and 林雨 credits; verify bilingual tabs and mobile layout, linking to Mureka for listening.
- [ ] Direct in-site playback of Lin Yu's songs awaits uploaded MP3/audio files; Mureka share pages do not expose stable public audio or an official embed.
- [x] Add Cycling throughout sports pages, navigation, community filters and bilingual album categories.
- [x] Create two Lin Yu cycling photos and add a two-photo example post to her community profile; verify swipe and full-post viewing.
- [x] Enable click-to-enlarge photos across pages and keep enlarged album photos stationary until manual navigation.
- [x] Support mobile left/right swipes in enlarged photos; include all content photos but exclude page covers.
- [x] Move the new pink Taekwondo guard and white-safety-shorts kick photos to Others; use the same kick photo with pink safety shorts as the replacement, retaining pink outfit, white stockings and high heels.
- [x] Add one new Lin Yu photo per sport using the homepage fifth photo's pink off-shoulder mini-skirt and white sheer stockings outfit; include all four in the album and verify display.
- [x] Use the uploaded JustIn Sports brand image in the header and footer.
- [x] Create the sporty English-language JustIn Sports homepage and shared navigation.
- [x] Create Taekwondo academy, Running, Badminton and Fitness pages.
- [x] Verify navigation, academy requirements and mobile layout.
- [x] Add photo galleries to all four club pages (photos feature female athletes).
- [x] Continue adding point-specific photos to each club's community activities and all four Taekwondo programmes.
- [x] Include male athletes alongside predominantly Chinese or white female athletes, including challenging movements.
- [x] Include children and male/female coaches in Taekwondo programme photos.
- [x] Replace device-only membership with authenticated Phase 4 accounts as requested.
- [x] Club join/leave and members-only group chat on club pages.
- [x] Club approvals: Our Community with Group chat / Members / Manage (approval toggle, approve/decline)
- [x] Club forum: topics, manager announcements pinned on top, delete own posts
- [x] Inbox My Community resolves catalogue and member-created clubs, placing owned clubs first; Enquiries tab for JustIn Sports is implemented (new enquiries only; live preview verification remains).
- [x] Show AI recommendations on discovery pages (Arena, signed-in).
- [ ] Two-account end-to-end check.
- [x] Replace the academy name in the Taekwondo scrolling banner with the five tenets.
- [x] Add a Taekwondo five tenets page with each tenet's meaning.
- [x] Verify the updated photos on every sports page.
- [x] List the five tenets in the Taekwondo teaser and remove Korean romanisation from the scrolling banner.
- [x] Add the newly uploaded night-court photo as the seventh photo in the Taekwondo Lin Yu gallery.
- [x] Add the white-skirt vertical-split photo as the ninth photo in the Taekwondo Lin Yu gallery.
- [x] Replace the third Badminton Lin Yu photo with a new airborne smash in a yellow crop top and white skirt.
- [x] Lin Yu album page + 8 home photos + View full album button
- [x] Copy the "Pink rally" photo to the Badminton Lin Yu carousel and add all previously made Lin Yu photos (including the retired backhand clear) to the album.
- [x] Add an "Others" tab to the Lin Yu album for flawed/outtake photos; moved the retired "Backhand clear" there.
- [x] Running 页林雨专栏（4 张：河畔晨跑 / 跑道起跑 / 公园拉伸 / 短裙跑步；夜景跑放入相册 Others）
- [x] Fitness 页林雨专栏（4 张：杠铃深蹲 / 哑铃训练 / 战绳 / 训练后休息）
- [x] 相册新增 Running / Fitness 分类，共 40 张
- [x] Fitness 页加第 5 张：短裙 + 短背心壶铃深蹲（露腰腹）
- [x] fit-5 壶铃照移入相册 Others；Fitness 页新增弯腰举铁照（fit-7 Bent-over row），共 6 张
- [x] 两张弯腰举铁照移出 Fitness，放入相册 Others（Fitness 剩 5 张，Others 13 张，相册 44 张）
- [x] Fitness 新增两张：单手哑铃划船（Bench row）、低角度杠铃硬拉（Deadlift）——参考用户上传动作，林雨单独出镜、白短背心+白短裙，共 7 张
- [x] Fitness 第7张换成渐变浅蓝短背心+白短裙+白打底裤+透明丝袜的深弯腰硬拉照；原本白色背心的硬拉照移入相册 Others
- [x] fit-11 蓝色硬拉照：白色透明过膝丝袜 + 林雨脸，接入 Fitness 轮播替换 fit-10，fit-10 移入 Others
- [x] fit-11 硬拉照：正脸微笑版放 Fitness（第7张），侧脸版 fit-11b 放相册 Others；相册 49 张
- [x] 全站英文/华语切换：i18n Context + 中文字典 + header EN/中 切换 + 全站接线（localStorage 记忆）
- [x] 林雨相册分页：12/24/48 张可选，箭头+页码翻页，切分类回第 1 页；点图放大、右键切换保留
- [x] 会员个人主页（/members/$id）加入相册区：林雨显示全部官方照片，其他会员显示社团+贴文照片，可放大查看
- [x] 贴文支持最多 20 张照片：发帖可附照片（自动压缩），贴文多图网格展示，个人主页相册收录贴文全部照片
- [x] 导航分类改为 Sports + Community：Sports 下拉子分类列出四个运动项目页

- [x] Community 页面（/community）：直接显示双列动态矩阵；旧海报、精神区块和照片墙已按新版要求移除，中英双语。
- [x] My Profile: show public profile view first, edit via button
- [ ] Remove duplicate Zhen Wei entry in identity switcher

## Day 1 (Profile Details template + stat lists)
- [x] Details "sports resume" template: sport/level/home-court/availability tags; person sections (story templates, experience, achievements, gear); venue sections (location & hours, facilities, layout, schedule, prices, coaches, star players, website); per-section "Show on profile"
- [x] Clickable Followers / Following / Clubs / Sessions lists with avatars linking to profiles; follower numbers now real
- [ ] Merchant pages (/merchants/$id) reuse the venue template — after Day 4 management rights

## Day 2 (Identity sandbox, real stats, privacy, clickable avatars)
- [x] Zhen Wei / JustIn Sports / Lin Yu act as separate users for follows, likes, saves, comments, club joins, group chat and forum (Enquiries still shared)
- [x] Notifications between identities; new kinds: followed member posted, forum post, club join / join request
- [x] Real stats: profile Clubs = real joined clubs; example-post likes are real shared counts
- [x] Post settings removed from Community; only on the active identity's own profile posts
- [x] Avatar + clickable name in group chat, forum, members list, comments and Inbox
- [ ] Example-post comments are still device-only (cloud posts are real)

## Day 3 (Publish → profile sync)
- [x] Clubs a member creates appear on their profile Clubs list immediately
- [x] Arena events hosted by a member are published to the cloud and appear on that identity's profile Sessions/Event tab
- [x] Members list Store products (name, price, photo, details); they appear in the Store and on that identity's profile Products tab
- [x] Day 4 step 1: /manage Managed Pages list (existing members except Zhen Wei/Lin Yu/JustIn Sports, all catalogue clubs/academies); JustIn Sports sees "Manage page" instead of Follow on managed pages.
- [ ] Day 4 next: per-page editing/publish-remove for managed pages; Publish As selector; managed-page messages/notifications routed to JustIn Sports with page labels.
- [x] Day 4 step 2: "Publish as" picker (JustIn Sports only) on posts, Arena events and Store products; server authorises managed pages via can_use_chat_identity.
- [ ] Day 4 remaining: edit managed page profiles; messages/notifications for managed pages routed to JustIn Sports Inbox with page labels; future JustIn-created clubs auto-listed.
- [x] Day 4 step 3: messages and like/comment/follow notifications for managed pages reach the JustIn Sports Inbox, prefixed with the page name; JustIn Sports replies as that page.
- [ ] Day 4 remaining: edit managed page profiles; future JustIn-created clubs auto-listed.
- [x] Day 4 step 4: JustIn Sports "Edit page" for managed member/club/academy pages (name, headline, bio); edits are public and shown everywhere the page appears; only the JustIn Sports admin can save.
- [ ] Day 4 remaining: future JustIn-created clubs auto-listed in Managed Pages; managed page photo/avatar editing.
- [x] Day 4 step 5: clubs record the creating identity; clubs/academies created as JustIn Sports join Managed Pages automatically and show on the creating identity's profile only.
- [ ] Remaining: managed page photo/avatar editing.

- [x] Day 5 step 1: private chat attachments (photo, video, audio, file up to 25 MB) with server-checked paths and signed links.
- [ ] Day 5 next: in-app voice recording, group-chat attachments, video cover posters + two-stage playback, forum interactions and member roles.
- [x] Day 5: two-stage video cards (muted preview → full-screen /videos/$id) on Community posts and Videos page.
- [x] Day 5: choose a custom video cover when posting (auto first frame by default).
- [ ] Day 5 next: forum interactions and member roles.
- [x] Day 5: forum likes and replies (manager/author can remove replies).
- [x] Club member roles (Member/Moderator) controlling forum management rights; forum like/reply notifications to topic authors.
- [x] Club Admin role, member ⋯ menu (promote/demote/remove) and role badges in member list.
- [x] Custom display-only member titles shown in member list, group chat and forum.
- [x] Show community custom titles + clubs on member profile
- [x] Community Clubs tab shows only clubs the member has joined, with those clubs' announcements as distinct announcement cards; removed the All/Photos/Videos media sub-filter. Verified signed-in in the preview: no media buttons, one announcement card tagged ANNOUNCEMENT, club post tagged with its club name; 13 community tests passed.

## Day 2 (WhatsApp-style Inbox)
- [x] My Clubs shows each club's latest chat message (attachment labels), relative time and unread badge; opening the club chat marks it read
- [x] Custom group chats: New group picker (following, followers, club members, search), create, send text/photo/video/audio/voice/file, member list, leave
- [x] Groups merged with direct chats in Inbox, sorted by latest activity, with previews, times and unread badges; JustIn Sports sees groups that include its managed pages (entity-labelled)
- [x] Verified: Zhen Wei created a group → JustIn Sports received it with name/avatar → replied → Zhen Wei saw the unread reply
- [x] Group settings: any member renames, changes photo and adds people; owner removes members and transfers ownership; owner leaving passes ownership to the longest-standing member. Verified rename, photo, transfer and reload on mobile.

## Day 3 (Send as + managed page images)
- [x] Send as switcher in direct chats, new messages and groups (personal / JustIn Sports / managed pages). Verified Kheow Bin → Zhen Wei DM with correct name/logo and unread badge.
- [x] Managed page logo/avatar and cover upload with restore; shows on the page, Inbox, groups, chats and notifications. Verified upload, visitor view and restore. Seeded members now show real names in chats instead of "Member".
- [x] Club/academy posts on Community, post pages, saved and Manage now use the page's uploaded logo (seeded posts included).
- [x] Day 4 (privacy): Sessions filter (All/Host/Activity/Class/Tournament); per-list privacy (Everyone/Followers only/Only me) for Followers/Following/Sessions/Clubs enforced by the database; club "Open community" switch lets signed-in non-members read the forum and member list (chat stays members-only). Verified owner setting + visitor lock in preview; open-club guest view not yet clicked through.
- [x] Day 5: Lin Yu AI enquiries notify both the JustIn Sports Inbox and the owner's personal notifications; join requests reach the owner and all club admins, applicants get approved/declined notices; announcements notify members and open the exact topic in the forum. Backend triggers verified in rolled-back SQL; notification-link tests pass. Browser click-through not run.
- [x] 手机 App 长按 Me 切换身份（网页版不变）


## Day 17 (5-credit cap)
- [x] Club-level badges in community header/member tools, manager editing and separate member roles/titles (no automatic member skill assignment).
- [x] Adaptive 1–9 photo grids, overflow count, shared swipe-down viewer, accessible interaction targets and distinct pinned announcements.
- [x] Rich club cards in direct/group messages, community navigation and external sharing preserved.
- [x] 31 focused tests pass; signed-in mobile join/share drawer, real club photo/name/count and community destination verified; preview build OK.
- [ ] Not end-to-end verified within this budget: manager level save/reload, direct/group send/recipient read-back and photo-grid gestures with uploaded media.
- [ ] Plaza club-level badge propagation remains pending.

## Day 18 (5-credit cap)
- [x] Event page /events/$id, attendee wall, sign-up sheet, ticket pass with QR, host roster and check-in, ticket/sign-up notifications; entries from Arena, club Events, merchant Events, profile, search and post tags.
- [x] Paid events: signing up holds the place; the fee goes to the host directly (in-app payment methods to be added later).
- [ ] Not verified in the browser: sign-up, ticket, roster and check-in on a phone; notification deep links.
- [ ] Not built: registered events in profile Sessions (server function listProfileSessions exists, not wired); AGENTS.md rule for event registration.

## Day 24 Part 2 (3.2 Credit budget)
- [x] Decouple Feed photos from Library permission.
- [x] Persist photo event links/removal and album title/cover/hiding with identity authorization.
- [x] Event-album return-photo shortcut.
- [x] Nine targeted rules passed; compilation checked.
- [ ] Signed-in photo/album save, reload, and independent-account privacy checks remain unverified.
- [ ] Permanent file deletion and standalone theme albums wait on further budget; do not delete Feed photos.

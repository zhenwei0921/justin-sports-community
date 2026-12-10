- Locations use geo.ts city ids via matchesLocation; legacy region names map on, so no data migration.

- Merchant and member-created club profiles share one public layout and separate Details leaf; populated tabs prevent empty navigation.
- Synchronize personal sport levels with preference/detail triggers in both directions; preserve unrelated resume fields and never expose private preference rows.
- Club branding stays in member_clubs and private storage; can_use_chat_identity authorizes owner publishing without giving platform admins access to independent clubs.
- AI Ambassador topic rules (Lin Yu-only publishing, dual listing) live in src/lib/posts.ts and are enforced again in the publish server function; UI filters alone are not trusted.
- App-mode chat fits the soft keyboard through --vvh/--vv-top/kb-open set once in AppExperience; chat avatars use QuickProfile (drawer in app mode, plain link on the website).
- New-chat recipients come from searchChatPeople (name search over public display fields, ranked in inbox.ts); never ask users to type IDs.
- Club community photo uploads follow club_settings.members_can_upload via canAttachPhotos, re-checked in createForumPost; the Library tab only aggregates forum photos, so there is one permission path.
- Club events carry club_id + members_only on hosted_events; RLS hides members-only rows from non-members and listClubEvents re-checks per identity (canSeeClubEvent). Club managers edit via can_manage_club_events, which excludes platform admins from independent clubs.
- Club mute and ownership transfer run only through set_club_mute / transfer_club_ownership; owner_id never changes through a plain update.
- Club chat channels are club_channels rows plus a built-in General (messages with no channel); read markers and unread counts are per channel via channelSince, so Inbox and the chat room never disagree.
- Club timetable phases, countdowns, month grouping and event-photo matching live in club-schedule.ts; event photos are matched by posting time (no link column), so Events and Library share one rule and one query cache.
- Page and post controls follow the identity in use, never the whole account: ownsClubProfile, useOwnedPages and canManagePost take the actor, so identities on one account cannot edit each other's pages or posts; can_use_chat_identity still authorizes the account on the server.
- Dialogs opened from a dropdown menu item use a non-modal menu and open after it closes; otherwise the page stays unclickable.
- Posts with several media items render through PostCarousel (video slide first, first photo is the video cover); feed cards for mixed posts link to /posts/$id.
- LocationPicker stops wheel/touchmove propagation on its popover so it scrolls inside dialogs (the dialog scroll lock otherwise swallows the gesture).

- Public reads of profile details, list privacy and catalogue visibility go through display-only DB functions, and album/product photos are signed server-side after an owner-folder check; open table or storage read policies would expose ownership and private files.
- Sport-specific sign-up questions live in event-fields.ts and are saved in event_registrations.custom_fields; the register server function re-checks them per the event's sport (checkFields), so unknown or invalid answers never reach the roster.

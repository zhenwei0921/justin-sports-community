- Locations use geo.ts city ids via matchesLocation; legacy region names map on, so no data migration.

- Merchant and member-created club profiles share one public layout and separate Details leaf; populated tabs prevent empty navigation.
- Synchronize personal sport levels with preference/detail triggers in both directions; preserve unrelated resume fields and never expose private preference rows.
- Club branding stays in member_clubs and private storage; can_use_chat_identity authorizes owner publishing without giving platform admins access to independent clubs.
- AI Ambassador topic rules (Lin Yu-only publishing, dual listing) live in src/lib/posts.ts and are enforced again in the publish server function; UI filters alone are not trusted.
- App-mode chat fits the soft keyboard through --vvh/--vv-top/kb-open set once in AppExperience; chat avatars use QuickProfile (drawer in app mode, plain link on the website).
- New-chat recipients come from searchChatPeople (name search over public display fields, ranked in inbox.ts); never ask users to type IDs.
- Club community photo uploads follow club_settings.members_can_upload via canAttachPhotos, re-checked in createForumPost; the Library tab only aggregates forum photos, so there is one permission path.

- Locations use geo.ts city ids via matchesLocation; legacy region names map on, so no data migration.

- Merchant and member-created club profiles share one public layout and separate Details leaf; populated tabs prevent empty navigation.
- Synchronize personal sport levels with preference/detail triggers in both directions; preserve unrelated resume fields and never expose private preference rows.
- Club branding stays in member_clubs and private storage; can_use_chat_identity authorizes owner publishing without giving platform admins access to independent clubs.

# JustIn Sports upgrade — phased plan

The brief is built first, in phases, keeping the current dark sporty look, logo, Lin Yu photos and EN/中文 switch (one language shown at a time). The zip is used only as a design reference (Community cards, Store layout).

## Phase 1 — Home and Sport pages
- Home hero: "Find your community" goes to Arena, "Explore the academy" becomes "Explore your sports" and goes to the Sports page, "Meet Lin Yu" goes to her profile. The Lin Yu slide is re-framed so her head shows on desktop.
- "Explore Your Sport" row: 4 cards visible, arrows, 3s auto-slide, plus an "Explore More" button.
- "View full album" becomes "Explore Lin Yu". Keep The JustIn Spirit. Add an About Us section. "Let's move together" becomes "Join Us Now" and opens the register form.
- New Sports page: a grid of 25 sports. New sports have no photos yet.
- Each sport page: the logo changes to "JustIn Badminton" and so on. Titles are simplified (Taekwondo, Badminton…). The old poster buttons are removed. Each page gets:
  - an intro to the sport
  - the Five Tenets (Taekwondo only)
  - From the community (popular posts)
  - What Brings Us Together
  - Our Club and Our Academy rows (arrows, 3s auto-slide)
  - "Our Star in [Sport]"

## Phase 2 — Merchant and Arena
- Merchant pages for Kheow Bin Taekwondo Academy (the Taekwondo programmes move here) and the JustIn Badminton/Running/Fitness/Cycling clubs. Each has Follow, follower counts, a group chat button, Events, Products and Programmes (including membership). Clicking an item opens a quick checkout popup.
- Arena: a map placeholder and filtered lists of Clubs, Academies, Activities, Tournaments, Classes and Programmes. Members can host an Activity or Tournament.

## Phase 3 — Community, User page, About, Store
- Community: new card design from the reference. The top poster is removed and old sections are dropped. It adds:
  - an "interest-based sorting" bar
  - posts with photos, short videos and music
  - tags linking to products, events, clubs or academies
  - like, comment, share and save
- User page: keeps the IG style. Adds Follow and Message buttons and Following | Followers counts. Tabs: Feed, Event, Clubs, Entertainment. Album moves into a new About page. Lin Yu's About page uses her full album with the brand video as its cover.
- Store: product grid with Buy Now and the quick checkout popup. Payments are a demo step for now.

## Phase 4 — Your 4 points
- Member login with Google, email and Lovable. Secure photo uploads to profiles.
- AI recommender: a member enters interests, level, location and availability and gets suggested activities and groups from the site.
- Messages and notifications.
- A JustIn Sports admin/management profile that owns all JustIn clubs and academies. zhenwei0921@gmail.com becomes admin now, or as soon as that account signs up.
- LinYu AI chatbot: a chat page with saved conversations, plus a bottom-right popup with her logo. Partnership or special questions go to the JustIn Sports profile as a notification.

## Technical details
- Static catalogues (sports, merchants, events, products) are tagged with sport_type and region_location, with a recommendation-sort placeholder.
- Phase 4 moves data into Lovable Cloud tables with RLS and a user_roles table for the admin. Uploads use a storage bucket. AI calls go through the server to the Lovable AI Gateway. Chat threads use a /linyu/$threadId route.
- Real checkout payments, live maps and group chat stay as placeholders unless requested.
- Each phase is verified in the browser on desktop and mobile.

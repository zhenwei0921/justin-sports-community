import type { EventExtras } from '@/lib/event-options';
// Browser-safe shared catalogue: every sport, merchant (club/academy), event and product.
// Each record carries sport_type × region_location tags for cross-filtering and future AI ranking.
import { clubs, type ClubId } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';

export type Region = string;
export const regions: Region[] = ['Kuala Lumpur', 'Selangor', 'Penang', 'Johor'];

export type Sport = { id: string; name: string; zh: string; image?: string | undefined; featured?: ClubId | undefined };

const extra: [string, string, string][] = [
  ['swimming', 'Swimming', '游泳'], ['football', 'Football', '足球'], ['basketball', 'Basketball', '篮球'],
  ['tennis', 'Tennis', '网球'], ['pickleball', 'Pickleball', '匹克球'], ['table-tennis', 'Table Tennis', '乒乓球'],
  ['volleyball', 'Volleyball', '排球'], ['yoga', 'Yoga', '瑜伽'], ['pilates', 'Pilates', '普拉提'],
  ['boxing', 'Boxing', '拳击'], ['muay-thai', 'Muay Thai', '泰拳'], ['karate', 'Karate', '空手道'],
  ['climbing', 'Climbing', '攀岩'], ['hiking', 'Hiking', '徒步'], ['golf', 'Golf', '高尔夫'],
  ['dance', 'Dance', '舞蹈'], ['squash', 'Squash', '壁球'], ['futsal', 'Futsal', '五人足球'],
  ['skateboarding', 'Skateboarding', '滑板'], ['triathlon', 'Triathlon', '铁人三项'],
];

// Real-life cover photo for each added sport (src/assets/sports-covers/<sport id>.jpg).
const coverFiles = import.meta.glob<string>('/src/assets/sports-covers/*.jpg', { eager: true, import: 'default' });
const sportCovers: Record<string, string> = Object.fromEntries(Object.entries(coverFiles).map(([path, url]) => [path.split('/').pop()?.replace(/\.jpg$/, '') ?? path, url]));

export const sports: Sport[] = [
  ...clubs.map(c => ({ id: c.id, name: c.name, zh: '', image: c.image, featured: c.id as ClubId })),
  ...extra.map(([id, name, zh]) => ({ id, name, zh, ...(sportCovers[id] ? { image: sportCovers[id] } : {}) })),
];
/** Sports with a JustIn wordmark image in /wordmarks. */
export const sportWordmarks = ['taekwondo', 'badminton', 'cycling', 'fitness', 'running', 'pickleball'];
export const sportName = (id: string) => sports.find(s => s.id === id)?.name ?? id;

export const sportIntro: Record<string, string> = {
  taekwondo: 'Taekwondo is a Korean martial art known for fast, high and spinning kicks. Training blends technique, forms (Poomsae), sparring (Kyorugi) and the values of respect and self-discipline, making it a complete sport for body and mind.',
  badminton: 'Badminton is one of the fastest racket sports in the world, with smashes topping 400 km/h. It rewards agility, quick reactions and smart shot-making, and is easy to start in singles or doubles.',
  running: 'Running is the simplest sport there is: a pair of shoes and the open road. It builds heart health and endurance, clears the mind, and from 5K to marathon it grows with every goal you set.',
  fitness: 'Fitness training combines strength, conditioning and mobility to build a body that is strong, capable and resilient. Progress is measurable, sessions scale to every level and the results carry into everyday life.',
  cycling: 'Cycling takes you further — on city cycleways, rolling hills or the open highway. It is low impact, great for endurance and best enjoyed in a group with a coffee stop along the way.',
};
export const genericIntro = 'A growing JustIn sport. Clubs, academies and events for this sport are coming soon — follow along and be the first to join.';

export type Merchant = { id: string; name: string; kind: 'club' | 'academy' | 'venue'; sport: string; region: Region; image?: string | undefined; official?: boolean; followers: number; bio: string; address: string; hours: string };
const img = (id: ClubId, i: number) => (programmePhotos as Record<ClubId, string[]>)[id][i];
export const merchants: Merchant[] = [
  { id: 'kheow-bin-taekwondo-academy', name: 'Kheow Bin Taekwondo Academy', kind: 'academy', sport: 'taekwondo', region: 'Kuala Lumpur', image: clubs[0].image, official: true, followers: 1280, bio: 'Taekwondo training for children and teenagers aged 5–18. Basic, Poomsae, Kyorugi and Fitness.', address: 'Cheras, Kuala Lumpur', hours: 'Mon–Sat · 3pm–9pm' },
  { id: 'justin-running-club', name: 'JustIn Running Club', kind: 'club', sport: 'running', region: 'Kuala Lumpur', image: clubs[1].image, official: true, followers: 2140, bio: 'Different paces. One crew. Social runs every week.', address: 'Taman Tasik Titiwangsa, KL', hours: 'Sat & Sun · 6:30am' },
  { id: 'justin-badminton-club', name: 'JustIn Badminton Club', kind: 'club', sport: 'badminton', region: 'Selangor', image: clubs[2].image, official: true, followers: 1860, bio: 'Good rallies. Better company. Social play and doubles nights.', address: 'Petaling Jaya, Selangor', hours: 'Tue & Fri · 8pm–11pm' },
  { id: 'justin-fitness-club', name: 'JustIn Fitness Club', kind: 'club', sport: 'fitness', region: 'Kuala Lumpur', image: clubs[3].image, official: true, followers: 1540, bio: 'Stronger together. Strength, conditioning and mobility.', address: 'Bangsar, Kuala Lumpur', hours: 'Daily · 7am–10pm' },
  { id: 'justin-cycling-club', name: 'JustIn Cycling Club', kind: 'club', sport: 'cycling', region: 'Selangor', image: clubs[4].image, official: true, followers: 980, bio: 'New roads. Good company. Weekend group rides.', address: 'Putrajaya Lake, Selangor', hours: 'Sun · 6am' },
  { id: 'justin-badminton-academy', name: 'JustIn Badminton Academy', kind: 'academy', sport: 'badminton', region: 'Kuala Lumpur', image: img('badminton', 1), official: true, followers: 760, bio: 'Structured coaching from basics to competition level.', address: 'Setapak, Kuala Lumpur', hours: 'Mon–Fri · 4pm–10pm' },
  { id: 'smash-crew-pj', name: 'Smash Crew PJ', kind: 'club', sport: 'badminton', region: 'Selangor', image: img('badminton', 3), followers: 420, bio: 'Friendly weeknight games in PJ.', address: 'SS2, Petaling Jaya', hours: 'Wed · 8pm' },
  { id: 'penang-shuttlers', name: 'Penang Shuttlers', kind: 'club', sport: 'badminton', region: 'Penang', image: img('badminton', 2), followers: 310, bio: 'Island badminton community.', address: 'George Town, Penang', hours: 'Sat · 3pm' },
  { id: 'jb-kickers-academy', name: 'JB Kickers Academy', kind: 'academy', sport: 'taekwondo', region: 'Johor', image: img('taekwondo', 2), followers: 290, bio: 'Kids Taekwondo in Johor Bahru.', address: 'Johor Bahru', hours: 'Mon–Sat · 4pm–8pm' },
  { id: 'kl-night-runners', name: 'KL Night Runners', kind: 'club', sport: 'running', region: 'Kuala Lumpur', image: img('running', 2), followers: 650, bio: 'City lights, easy kilometres.', address: 'KLCC Park', hours: 'Thu · 8:30pm' },
  { id: 'pace-lab-academy', name: 'Pace Lab Running Academy', kind: 'academy', sport: 'running', region: 'Selangor', image: img('running', 3), followers: 380, bio: 'Coached plans from 5K to marathon.', address: 'Shah Alam', hours: 'Sat · 7am' },
  { id: 'iron-temple', name: 'Iron Temple Strength', kind: 'club', sport: 'fitness', region: 'Penang', image: img('fitness', 2), followers: 510, bio: 'Barbells and good vibes.', address: 'Bayan Lepas, Penang', hours: 'Daily · 6am–11pm' },
  { id: 'move-academy', name: 'Move Fitness Academy', kind: 'academy', sport: 'fitness', region: 'Kuala Lumpur', image: img('fitness', 3), followers: 470, bio: 'Certified coaching and small-group classes.', address: 'Mont Kiara, KL', hours: 'Mon–Sat · 7am–9pm' },
  { id: 'hill-chasers', name: 'Hill Chasers', kind: 'club', sport: 'cycling', region: 'Selangor', image: img('cycling', 0), followers: 260, bio: 'Climbs, descents and kopi.', address: 'Hulu Langat', hours: 'Sat · 6am' },
  { id: 'cycle-skills-academy', name: 'Cycle Skills Academy', kind: 'academy', sport: 'cycling', region: 'Kuala Lumpur', image: img('cycling', 1), followers: 180, bio: 'Bike handling and safe group riding.', address: 'Bukit Jalil', hours: 'Sun · 8am' },
  // Day 16 Part 2: sample hosts so every Arena event links to a merchant page and shows on that merchant's Events tab.
  { id: 'hk-shuttle-friends', name: 'HK Shuttle Friends', kind: 'club', sport: 'badminton', region: 'Hong Kong', image: img('badminton', 1), followers: 140, bio: 'Friendly open badminton in Kowloon.', address: 'Kowloon, Hong Kong', hours: 'Sat · 2pm' },
  { id: 'singapore-sunday-runners', name: 'Singapore Sunday Runners', kind: 'club', sport: 'running', region: 'Singapore Central', image: img('running', 1), followers: 230, bio: 'Sunrise social runs by the bay.', address: 'Marina Bay, Singapore', hours: 'Sun · 7am' },
  { id: 'johor-coastal-runners', name: 'Johor Coastal Runners', kind: 'club', sport: 'running', region: 'Johor', image: img('running', 0), followers: 190, bio: 'Coastal runs and race-day crew in Johor Bahru.', address: 'Johor Bahru waterfront', hours: 'Sun · 6:30am' },
  { id: 'kl-pickle-social', name: 'KL Pickle Social', kind: 'club', sport: 'pickleball', region: 'Kuala Lumpur', followers: 310, bio: 'Round robins and friendly matches for every level.', address: 'Kuala Lumpur', hours: 'Sun · 4pm' },
  { id: 'selangor-pickle-coaches', name: 'Selangor Pickle Coaches', kind: 'academy', sport: 'pickleball', region: 'Selangor', followers: 150, bio: 'Beginner-friendly pickleball coaching.', address: 'Subang, Selangor', hours: 'Sat · 10am' },
];
export const findMerchant = (id: string) => merchants.find(m => m.id === id);
/** Demo venues, managed by JustIn Sports until real venue partners are onboarded. */
const venueRows: Omit<Merchant, 'kind' | 'official'>[] = [
  { id: 'justin-venue-pj-badminton-hall', name: 'PJ Badminton Hall', sport: 'badminton', region: 'Selangor', image: img('badminton', 3), followers: 420, bio: '8 sprung-floor badminton courts with bookable hourly slots, changing rooms and a pro shop.', address: 'Section 14, Petaling Jaya, Selangor', hours: 'Daily · 9am–11pm' },
  { id: 'justin-venue-kl-pickle-courts', name: 'KL Pickle Courts', sport: 'pickleball', region: 'Kuala Lumpur', image: sports.find(s => s.id === 'pickleball')?.image, followers: 380, bio: '6 indoor pickleball courts with paddle rental, open play evenings and beginner clinics.', address: 'Bukit Jalil, Kuala Lumpur', hours: 'Daily · 8am–11pm' },
  { id: 'justin-venue-titiwangsa-track', name: 'Titiwangsa Lake Running Track', sport: 'running', region: 'Kuala Lumpur', image: img('running', 0), followers: 610, bio: 'Scenic 4 km lakeside loop with a marked 400 m track, water points and weekend pacer groups.', address: 'Taman Tasik Titiwangsa, Kuala Lumpur', hours: 'Daily · 5am–10pm' },
  { id: 'justin-venue-cheras-dojang', name: 'Cheras Martial Arts Dojang', sport: 'taekwondo', region: 'Kuala Lumpur', image: img('taekwondo', 1), followers: 290, bio: 'Mat-floor dojang with sparring zone, available for classes, gradings and private hire.', address: 'Taman Connaught, Cheras, Kuala Lumpur', hours: 'Mon–Sat · 10am–10pm' },
  { id: 'justin-venue-penang-barbell', name: 'Penang Barbell Studio', sport: 'fitness', region: 'Penang', image: img('fitness', 0), followers: 340, bio: 'Strength studio with racks, platforms and a functional zone. Day passes and small-group hire.', address: 'Bayan Lepas, Penang', hours: 'Daily · 6am–11pm' },
  { id: 'justin-venue-johor-cycling-hub', name: 'Johor Waterfront Cycling Hub', sport: 'cycling', region: 'Johor', image: img('cycling', 2), followers: 260, bio: 'Start point for waterfront group rides with bike hire, repair stand and secure parking.', address: 'Johor Bahru Waterfront, Johor', hours: 'Daily · 6am–9pm' },
];
merchants.push(...venueRows.map((v): Merchant => ({ ...v, kind: 'venue', official: true })));
export const officialVenues = merchants.filter(m => m.official && m.kind === 'venue');

export const merchantsFor = (sport: string, kind: Merchant['kind']) =>
  rankByInterest(merchants.filter(m => m.sport === sport && m.kind === kind)).sort((a, b) => Number(!!b.official) - Number(!!a.official) || b.followers - a.followers);

export type EventKind = 'activity' | 'tournament' | 'class' | 'programme';
export type ArenaEvent = { id: string; title: string; kind: EventKind; sport: string; region: Region; merchantId?: string; host?: string; hostKey?: string | undefined; hostAvatar?: string; date: string; endsAt?: string | undefined; membersOnly?: boolean | undefined; place: string; price: number; spots: number; image?: string | undefined; description: string } & EventExtras;
export const arenaEvents: ArenaEvent[] = [
  { id: 'e1', title: 'Saturday Sunrise 10K', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', merchantId: 'justin-running-club', date: 'Sat · 6:30am', place: 'Titiwangsa Lake', price: 0, spots: 60, image: img('running', 0), description: 'Social 10K at conversational pace. Coffee after.' },
  { id: 'e2', title: 'Doubles Night Open', kind: 'tournament', sport: 'badminton', region: 'Selangor', merchantId: 'justin-badminton-club', date: 'Fri · 8pm', place: 'PJ Badminton Hall', price: 30, spots: 32, image: img('badminton', 3), description: 'Friendly doubles tournament, all levels welcome.' },
  { id: 'e3', title: 'Kids Poomsae Class', kind: 'class', sport: 'taekwondo', region: 'Kuala Lumpur', merchantId: 'kheow-bin-taekwondo-academy', date: 'Mon & Wed · 5pm', place: 'Kheow Bin Dojang', price: 180, spots: 20, image: img('taekwondo', 1), description: 'Monthly class for ages 5–12.' },
  { id: 'e4', title: 'Strength Starter 8-Week', kind: 'programme', sport: 'fitness', region: 'Kuala Lumpur', merchantId: 'justin-fitness-club', date: 'Starts 1 Nov', place: 'JustIn Fitness Bangsar', price: 399, spots: 12, image: img('fitness', 0), description: 'Coached 8-week package, 2 sessions a week.' },
  { id: 'e5', title: 'Putrajaya Lake Loop', kind: 'activity', sport: 'cycling', region: 'Selangor', merchantId: 'justin-cycling-club', date: 'Sun · 6am', place: 'Putrajaya', price: 0, spots: 40, image: img('cycling', 2), description: '40 km easy group ride.' },
  { id: 'e6', title: 'Kyorugi Junior Cup', kind: 'tournament', sport: 'taekwondo', region: 'Johor', merchantId: 'jb-kickers-academy', date: '23 Nov · 9am', place: 'JB Sports Complex', price: 50, spots: 80, image: img('taekwondo', 3), description: 'Junior sparring tournament.' },
  { id: 'e7', title: 'Badminton Basics Class', kind: 'class', sport: 'badminton', region: 'Kuala Lumpur', merchantId: 'justin-badminton-academy', date: 'Tue · 7pm', place: 'Setapak Courts', price: 120, spots: 16, image: img('badminton', 1), description: 'Grip, footwork and core shots.' },
  { id: 'e8', title: 'Club Membership Promo', kind: 'programme', sport: 'running', region: 'Kuala Lumpur', merchantId: 'justin-running-club', date: 'This month', place: 'Online', price: 99, spots: 200, image: img('running', 1), description: 'Annual VIP membership with club perks.' },
  // Day 16 Part 2: sample listings across sports and regions so every Arena tab has enough to scroll.
  // Weekly slots ("Sat · 7am") recur forever; one-off dates use "D Mon YYYY, h:mm AM" so the Arena calendar can match the exact day.
  // Events outside Malaysia are free because the Arena card always prints prices in RM.
  { id: 'e9', title: 'Wednesday Social Doubles', kind: 'activity', sport: 'badminton', region: 'Selangor', merchantId: 'smash-crew-pj', date: 'Wed · 8pm', place: 'SS2 Community Sports Hall, Petaling Jaya', price: 12, spots: 24, image: img('badminton', 3), description: 'Rotating doubles partners, all levels. Shuttles provided.' },
  { id: 'e10', title: 'Penang Weekend Rally', kind: 'activity', sport: 'badminton', region: 'Penang', merchantId: 'penang-shuttlers', date: 'Sat · 3pm', place: 'George Town Community Hall', price: 10, spots: 20, image: img('badminton', 2), description: 'Relaxed weekend games on the island. Bring your racket and a friend.' },
  { id: 'e11', title: 'Kowloon Social Badminton', kind: 'activity', sport: 'badminton', region: 'Hong Kong', merchantId: 'hk-shuttle-friends', date: 'Sat · 2pm', place: 'Community sports centre, Kowloon', price: 0, spots: 16, image: img('badminton', 1), description: 'Friendly open play for newcomers and regulars.' },
  { id: 'e12', title: 'Penang Island Doubles Open', kind: 'tournament', sport: 'badminton', region: 'Penang', merchantId: 'penang-shuttlers', date: '19 Dec 2026, 9:00 AM', place: 'Penang Island Sports Hall', price: 40, spots: 48, image: img('badminton', 0), description: 'One-day doubles knockout with a consolation draw. Social and competitive brackets.' },
  { id: 'e13', title: 'KL Night Run 8K', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', merchantId: 'kl-night-runners', date: 'Thu · 8:30pm', place: 'KLCC Park', price: 0, spots: 50, image: img('running', 2), description: 'Easy 8K around the city lights. Walk breaks welcome.' },
  { id: 'e14', title: 'Shah Alam Tempo Tuesday', kind: 'activity', sport: 'running', region: 'Selangor', merchantId: 'pace-lab-academy', date: 'Tue · 7pm', place: 'Taman Tasik Shah Alam', price: 15, spots: 30, image: img('running', 3), description: 'Coached tempo intervals in small pace groups.' },
  { id: 'e15', title: 'Marina Bay Sunday Run', kind: 'activity', sport: 'running', region: 'Singapore Central', merchantId: 'singapore-sunday-runners', date: 'Sun · 7am', place: 'Marina Bay waterfront promenade', price: 0, spots: 60, image: img('running', 1), description: 'Sunrise social run along the bay, then coffee.' },
  { id: 'e16', title: 'Johor Coastal 10K Challenge', kind: 'tournament', sport: 'running', region: 'Johor', merchantId: 'johor-coastal-runners', date: '10 Jan 2027, 6:30 AM', place: 'Johor Bahru waterfront', price: 35, spots: 200, image: img('running', 0), description: 'Timed 10K along the coast with finisher medals.' },
  { id: 'e17', title: 'Hulu Langat Hill Ride', kind: 'activity', sport: 'cycling', region: 'Selangor', merchantId: 'hill-chasers', date: 'Sat · 6am', place: 'Hulu Langat', price: 0, spots: 25, image: img('cycling', 1), description: 'Rolling climbs and a kopi stop. Helmet and lights required.' },
  { id: 'e18', title: 'Bukit Jalil Skills & Social Ride', kind: 'activity', sport: 'cycling', region: 'Kuala Lumpur', merchantId: 'cycle-skills-academy', date: 'Sun · 8am', place: 'Bukit Jalil', price: 20, spots: 20, image: img('cycling', 2), description: 'Bike handling drills followed by an easy group loop.' },
  { id: 'e19', title: 'Hill Climb Challenge', kind: 'tournament', sport: 'cycling', region: 'Selangor', merchantId: 'hill-chasers', date: '16 Jan 2027, 6:30 AM', place: 'Hulu Langat', price: 30, spots: 60, image: img('cycling', 0), description: 'Timed hill climb for all categories. Chip timing and prizes.' },
  { id: 'e20', title: 'Penang Barbell Open Gym', kind: 'activity', sport: 'fitness', region: 'Penang', merchantId: 'iron-temple', date: 'Mon & Thu · 7pm', place: 'Bayan Lepas, Penang', price: 15, spots: 30, image: img('fitness', 2), description: 'Open barbell sessions with a coach on the floor.' },
  { id: 'e21', title: 'Mont Kiara Sunrise Bootcamp', kind: 'class', sport: 'fitness', region: 'Kuala Lumpur', merchantId: 'move-academy', date: 'Tue & Fri · 6:30am', place: 'Mont Kiara, Kuala Lumpur', price: 25, spots: 25, image: img('fitness', 3), description: 'Small-group conditioning to start the day.' },
  { id: 'e22', title: 'Team Fitness Throwdown', kind: 'tournament', sport: 'fitness', region: 'Kuala Lumpur', merchantId: 'justin-fitness-club', date: '2 Jan 2027, 10:00 AM', place: 'JustIn Fitness Bangsar', price: 30, spots: 40, image: img('fitness', 1), description: 'Team-of-three workout challenge with scaled options for every level.' },
  { id: 'e23', title: 'Pickleball Social Round Robin', kind: 'activity', sport: 'pickleball', region: 'Kuala Lumpur', merchantId: 'kl-pickle-social', date: 'Sun · 4pm', place: 'Public pickleball courts, Kuala Lumpur', price: 20, spots: 24, description: 'Rotating partners every round. Paddles to borrow.' },
  { id: 'e24', title: 'Beginner Pickleball Intro', kind: 'class', sport: 'pickleball', region: 'Selangor', merchantId: 'selangor-pickle-coaches', date: 'Sat · 10am', place: 'Community sports hall, Subang', price: 30, spots: 16, description: 'Rules, scoring and your first rallies in one morning.' },
  { id: 'e25', title: 'KL Pickleball Open Doubles', kind: 'tournament', sport: 'pickleball', region: 'Kuala Lumpur', merchantId: 'kl-pickle-social', date: '23 Jan 2027, 9:00 AM', place: 'Indoor courts, Kuala Lumpur', price: 50, spots: 32, description: 'Round-robin pools then playoffs. Beginner and intermediate divisions.' },
  { id: 'e26', title: 'Family Dojang Day', kind: 'activity', sport: 'taekwondo', region: 'Johor', merchantId: 'jb-kickers-academy', date: 'Sat · 10am', place: 'Johor Bahru', price: 0, spots: 40, image: img('taekwondo', 2), description: 'Open training for kids and parents. Try basics, Poomsae and light pad work.' },
  { id: 'e27', title: 'Selangor Junior Poomsae Cup', kind: 'tournament', sport: 'taekwondo', region: 'Selangor', merchantId: 'kheow-bin-taekwondo-academy', date: '9 Jan 2027, 9:00 AM', place: 'Community sports hall, Selangor', price: 45, spots: 60, image: img('taekwondo', 1), description: 'Junior forms competition by age and belt group, ages 5–18.' },
  { id: 'e28', title: 'Teens Kyorugi Sparring Clinic', kind: 'class', sport: 'taekwondo', region: 'Kuala Lumpur', merchantId: 'kheow-bin-taekwondo-academy', date: 'Fri · 6pm', place: 'Kheow Bin Dojang', price: 35, spots: 20, image: img('taekwondo', 3), description: 'Controlled sparring drills for teens. Full protective gear required.' },
];

// AI recommendation placeholder: today it keeps catalogue order; later it can rank by member interests.
export function rankByInterest<T extends { sport: string; region: Region }>(items: T[], interests?: { sports?: string[]; region?: Region }): T[] {
  if (!interests) return items;
  const score = (x: T) => (interests.sports?.includes(x.sport) ? 2 : 0) + (interests.region === x.region ? 1 : 0);
  return [...items].sort((a, b) => score(b) - score(a));
}

// Official JustIn Sports entities shown on the brand profile and its Manage Console.
export const officialClubs = merchants.filter(m => m.official && m.kind === 'club');
export const officialAcademies = merchants.filter(m => m.official && m.kind === 'academy');
export const isOfficialMerchant = (id?: string) => !!id && merchants.some(m => m.id === id && m.official);
export const officialEvents = arenaEvents.filter(e => isOfficialMerchant(e.merchantId));

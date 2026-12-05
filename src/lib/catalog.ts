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

export const sports: Sport[] = [
  ...clubs.map(c => ({ id: c.id, name: c.name, zh: '', image: c.image, featured: c.id as ClubId })),
  ...extra.map(([id, name, zh]) => ({ id, name, zh })),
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

export type Merchant = { id: string; name: string; kind: 'club' | 'academy'; sport: string; region: Region; image?: string | undefined; official?: boolean; followers: number; bio: string; address: string; hours: string };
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
];
export const findMerchant = (id: string) => merchants.find(m => m.id === id);
export const merchantsFor = (sport: string, kind: Merchant['kind']) =>
  rankByInterest(merchants.filter(m => m.sport === sport && m.kind === kind)).sort((a, b) => Number(!!b.official) - Number(!!a.official) || b.followers - a.followers);

export type EventKind = 'activity' | 'tournament' | 'class' | 'programme';
export type ArenaEvent = { id: string; title: string; kind: EventKind; sport: string; region: Region; merchantId?: string; host?: string; hostAvatar?: string; date: string; place: string; price: number; spots: number; image?: string | undefined; description: string };
export const arenaEvents: ArenaEvent[] = [
  { id: 'e1', title: 'Saturday Sunrise 10K', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', merchantId: 'justin-running-club', date: 'Sat · 6:30am', place: 'Titiwangsa Lake', price: 0, spots: 60, image: img('running', 0), description: 'Social 10K at conversational pace. Coffee after.' },
  { id: 'e2', title: 'Doubles Night Open', kind: 'tournament', sport: 'badminton', region: 'Selangor', merchantId: 'justin-badminton-club', date: 'Fri · 8pm', place: 'PJ Badminton Hall', price: 30, spots: 32, image: img('badminton', 3), description: 'Friendly doubles tournament, all levels welcome.' },
  { id: 'e3', title: 'Kids Poomsae Class', kind: 'class', sport: 'taekwondo', region: 'Kuala Lumpur', merchantId: 'kheow-bin-taekwondo-academy', date: 'Mon & Wed · 5pm', place: 'Kheow Bin Dojang', price: 180, spots: 20, image: img('taekwondo', 1), description: 'Monthly class for ages 5–12.' },
  { id: 'e4', title: 'Strength Starter 8-Week', kind: 'programme', sport: 'fitness', region: 'Kuala Lumpur', merchantId: 'justin-fitness-club', date: 'Starts 1 Nov', place: 'JustIn Fitness Bangsar', price: 399, spots: 12, image: img('fitness', 0), description: 'Coached 8-week package, 2 sessions a week.' },
  { id: 'e5', title: 'Putrajaya Lake Loop', kind: 'activity', sport: 'cycling', region: 'Selangor', merchantId: 'justin-cycling-club', date: 'Sun · 6am', place: 'Putrajaya', price: 0, spots: 40, image: img('cycling', 2), description: '40 km easy group ride.' },
  { id: 'e6', title: 'Kyorugi Junior Cup', kind: 'tournament', sport: 'taekwondo', region: 'Johor', merchantId: 'jb-kickers-academy', date: '23 Nov · 9am', place: 'JB Sports Complex', price: 50, spots: 80, image: img('taekwondo', 3), description: 'Junior sparring tournament.' },
  { id: 'e7', title: 'Badminton Basics Class', kind: 'class', sport: 'badminton', region: 'Kuala Lumpur', merchantId: 'justin-badminton-academy', date: 'Tue · 7pm', place: 'Setapak Courts', price: 120, spots: 16, image: img('badminton', 1), description: 'Grip, footwork and core shots.' },
  { id: 'e8', title: 'Club Membership Promo', kind: 'programme', sport: 'running', region: 'Kuala Lumpur', merchantId: 'justin-running-club', date: 'This month', place: 'Online', price: 99, spots: 200, image: img('running', 1), description: 'Annual VIP membership with club perks.' },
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

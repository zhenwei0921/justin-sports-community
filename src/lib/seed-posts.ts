import type { Post } from './members';
import type { ClubId } from './clubs';
import { programmePhotos } from './programme-photos';
import linYuRun from '@/assets/lin-yu-run-1.jpg';
import linYuFit from '@/assets/lin-yu-fit-2.jpg';
import linYuBad from '@/assets/lin-yu-bad-idol.jpg';
import cycling1 from '@/assets/lin-yu-cycling-1.jpg';
import cycling2 from '@/assets/lin-yu-cycling-2.jpg';
const p = programmePhotos;
const at = (list: readonly string[], i: number): string => list[i] ?? list[0] ?? linYuRun;
export const seedPosts: Post[] = [
  { id: 'lin-yu-cycling-intro', memberId: 'lin-yu', sport: 'cycling', image: cycling1, photos: [cycling1, cycling2], text: 'Two wheels, a little sunshine and a whole new way to move. Pink by the lake, blue on the cycleway — which ride is your favourite? See you with JustIn Cycling Club! 🚲 #JustInCycling #RideTogether', time: 'now', likes: 0 },
  { id: 's1', memberId: 'lin-yu', sport: 'badminton', image: linYuBad, text: 'Evening rally session with the club. Who is joining Friday?', time: '2h', likes: 324 },
  { id: 's2', memberId: 'mei-chen', sport: 'running', image: at(p.running, 0), text: 'Sunrise 10K done. New pace record for the group!', time: '5h', likes: 88 },
  { id: 's3', memberId: 'sophie-tan', sport: 'fitness', image: at(p.fitness, 2), text: 'Leg day complete. Shaking but happy.', time: '8h', likes: 61 },
  { id: 's4', memberId: 'emma-wong', sport: 'taekwondo', image: at(p.taekwondo, 2), text: 'Poomsae practice with the juniors today. So proud of them.', time: '1d', likes: 112 },
  { id: 's5', memberId: 'jason-lim', sport: 'badminton', image: at(p.badminton, 2), text: 'Footwork drill of the week: six-corner shadow, 3 sets.', time: '1d', likes: 74 },
  { id: 's6', memberId: 'lin-yu', sport: 'running', image: linYuRun, text: 'Riverside run before the sun sets. Find your pace.', time: '2d', likes: 451 },
  { id: 's7', memberId: 'lin-yu', sport: 'fitness', image: linYuFit, text: 'Strong is the new pretty.', time: '3d', likes: 502 },
].map((post, i) => ({ ...post, sport: post.sport as ClubId, category: 'Training' as const, region: i % 3 === 0 ? 'Selangor' as const : 'Kuala Lumpur' as const, createdAt: 100 - i }));
seedPosts[0] = { ...seedPosts[0], id: 'lin-yu-cycling-intro', memberId: 'lin-yu', sport: 'cycling', text: seedPosts[0]?.text ?? '', time: 'now', likes: 0, category: 'Lifestyle', tags: [{ kind: 'merchant', id: 'justin-cycling-club' }] };
seedPosts.push(
  { id: 'nutrition-note', memberId: 'sophie-tan', sport: 'fitness', category: 'Nutrition', region: 'Kuala Lumpur', text: 'What is in your post-training bowl? Share your favourite recovery meal with the crew.', time: '4h', likes: 46, createdAt: 90 },
  { id: 'gear-note', memberId: 'jason-lim', sport: 'badminton', category: 'Gear Review', region: 'Selangor', image: at(p.badminton, 3), text: 'Court kit check: comfort, grip and freedom to move. What do you look for in a training shirt?', time: '6h', likes: 57, createdAt: 89, tags: [{ kind: 'product', id: 'justin-badminton-club-shirt' }] },
  { id: 'recovery-note', memberId: 'mei-chen', sport: 'running', category: 'Recovery', region: 'Kuala Lumpur', image: at(p.running, 3), text: 'Slow down after the finish line. A little mobility and a relaxed cooldown with the crew.', time: '7h', likes: 83, createdAt: 88, tags: [{ kind: 'event', id: 'e1' }] },
  { id: 'academy-note', memberId: 'kheow-bin-taekwondo-academy', sport: 'taekwondo', category: 'Training', region: 'Kuala Lumpur', image: at(p.taekwondo, 1), text: 'Small steps. Growing confidence. Basic, Poomsae, Kyorugi and Fitness for ages 5–18.', time: '1d', likes: 96, createdAt: 87, tags: [{ kind: 'merchant', id: 'kheow-bin-taekwondo-academy' }] },
);


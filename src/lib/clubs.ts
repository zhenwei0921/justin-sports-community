import running from '@/assets/running.jpg';
import running2 from '@/assets/running-2.jpg';
import running3 from '@/assets/running-3.jpg';
import running4 from '@/assets/running-4.jpg';
import taekwondo from '@/assets/taekwondo.jpg';
import taekwondo2 from '@/assets/taekwondo-2.jpg';
import taekwondo3 from '@/assets/taekwondo-3.jpg';
import taekwondo4 from '@/assets/taekwondo-4.jpg';
import badminton from '@/assets/badminton.jpg';
import badminton2 from '@/assets/badminton-2.jpg';
import badminton3 from '@/assets/badminton-3.jpg';
import badminton4 from '@/assets/badminton-4.jpg';
import fitness from '@/assets/fitness.jpg';
import fitness2 from '@/assets/fitness-2.jpg';
import fitness3 from '@/assets/fitness-3.jpg';
import fitness4 from '@/assets/fitness-4.jpg';
import cycling from '@/assets/cycling-community.jpg';
import cycling1 from '@/assets/lin-yu-cycling-1.jpg';
import cycling2 from '@/assets/lin-yu-cycling-2.jpg';

export const academyAgeRange = { min: 5, max: 18 };
export const academyPrograms = ['Basic', 'Poomsae', 'Kyorugi', 'Fitness'];
export const taekwondoTenets = [
  { en: 'COURTESY', ko: 'Ye-Ui', hangul: '예의', meaning: 'Respect for your instructors, your training partners and everyone around you — good manners and humility, inside the dojang and outside it.' },
  { en: 'INTEGRITY', ko: 'Yom-Chi', hangul: '염치', meaning: 'A strong sense of right and wrong. Being honest with yourself and others, owning your mistakes and keeping your principles when no one is watching.' },
  { en: 'PERSEVERANCE', ko: 'In-Nae', hangul: '인내', meaning: 'The will to keep going. Staying patient and steady when the training gets hard and progress feels slow.' },
  { en: 'SELF-CONTROL', ko: 'Guk-Gi', hangul: '극기', meaning: 'Command of your body, your emotions and your thoughts. Discipline over impulse, so that skill is never misused.' },
  { en: 'INDOMITABLE SPIRIT', ko: 'Baek-Jeol-Bul-Gul', hangul: '백절불굴', meaning: 'Courage that does not break. Standing up for what is right with confidence and refusing to be intimidated.' },
];
export const clubs = [
  { id: 'taekwondo', path: '/taekwondo', name: 'Taekwondo', fullName: 'Kheow Bin Taekwondo Academy', image: taekwondo, gallery: [taekwondo2, taekwondo3, taekwondo4], tag: 'The academy', line: 'Small steps. Stronger futures.', title: 'CONFIDENCE.\nONE KICK AT A TIME.', description: 'A place for young minds to grow and young athletes to shine. Discover Taekwondo training for children and teenagers aged 5–18.', eyebrow: 'Discipline meets possibility', programs: [
    { name: 'Basic', description: 'Build a strong foundation with stances, kicks, blocks and the values of Taekwondo.' },
    { name: 'Poomsae', description: 'Find focus, balance and precision through the art of structured movement.' },
    { name: 'Kyorugi', description: 'Develop timing, footwork and confidence through controlled sparring practice.' },
    { name: 'Fitness', description: 'Grow stronger with age-appropriate conditioning, coordination and mobility.' },
  ] },
  { id: 'running', path: '/running', name: 'Running', fullName: 'JustIn Running Club', image: running, gallery: [running2, running3, running4], tag: 'The run crew', line: 'Your pace. Our people.', title: 'JUSTIN\nRUNNING CLUB.', description: 'First kilometre or next personal best. Find your rhythm, share the road and make every run about more than the finish line.', eyebrow: 'Different paces. One crew.', programs: [
    { name: 'Social runs', description: 'Easy conversations, shared kilometres and a crew to keep you moving.' },
    { name: 'Start running', description: 'Build confidence and find a comfortable rhythm, one step at a time.' },
    { name: 'Go further', description: 'Share your goals and enjoy the journey towards a stronger, longer run.' },
    { name: 'Cool down', description: 'Take time to recover, reconnect and celebrate showing up together.' },
  ] },
  { id: 'badminton', path: '/badminton', name: 'Badminton', fullName: 'JustIn Badminton Club', image: badminton, gallery: [badminton2, badminton3, badminton4], tag: 'The court crew', line: 'Good rallies. Better company.', title: 'JUSTIN\nBADMINTON CLUB.', description: 'Come for the rallies. Stay for the people. A community brought together by a love of the game, on and off the court.', eyebrow: 'Meet you on the court', programs: [
    { name: 'Social play', description: 'Connect with fellow players over friendly games and good rallies.' },
    { name: 'The basics', description: 'Explore grip, footwork and shots as you find your confidence on court.' },
    { name: 'Doubles', description: 'Team up, build connections and share the fun on both sides of the net.' },
    { name: 'Game on', description: 'Challenge each other with friendly matches and a community-first spirit.' },
  ] },
  { id: 'fitness', path: '/fitness', name: 'Fitness', fullName: 'JustIn Fitness Club', image: fitness, gallery: [fitness2, fitness3, fitness4], tag: 'The strong crew', line: 'Stronger together. Always.', title: 'JUSTIN\nFITNESS CLUB.', description: 'More than reps and sets. Find people who lift you up, celebrate your progress and make showing up the best part of your day.', eyebrow: 'Your effort. Our energy.', programs: [
    { name: 'Strength', description: 'Build a stronger foundation and support each other through every rep.' },
    { name: 'Conditioning', description: 'Bring your energy to movement that challenges and connects the group.' },
    { name: 'Mobility', description: 'Make space for better movement, balance and an active everyday life.' },
    { name: 'Community', description: 'Share the effort, celebrate small wins and keep each other motivated.' },
  ] },
  { id: 'cycling', path: '/cycling', name: 'Cycling', fullName: 'JustIn Cycling Club', image: cycling, gallery: [cycling, cycling1, cycling2], tag: 'The ride crew', line: 'New roads. Good company.', title: 'JUSTIN\nCYCLING CLUB.', description: 'Easy spins or longer adventures. Share the road, discover new routes and find your people on two wheels.', eyebrow: 'Two wheels. One crew.', programs: [
    { name: 'Social rides', description: 'Relaxed rides, shared scenery and good company along the way.' },
    { name: 'Ride essentials', description: 'Build confidence with bike checks, helmet fit and safe group riding habits.' },
    { name: 'Explore further', description: 'Discover new routes and build endurance together, one kilometre at a time.' },
    { name: 'Coffee stops', description: 'Refuel, reconnect and celebrate the ride with your crew.' },
  ] },
] as const;
export type ClubId = typeof clubs[number]['id'];
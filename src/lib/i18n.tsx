import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'zh';

const zh: Record<string, string> = {
  // Header / footer
  'Home': '首页',
  'Find your community': '寻找你的社群',
  'Community': '社群',
  // Community page
  'The people behind the movement': '运动背后的人们',
  'ONE COMMUNITY.': '一个社群。',
  'SHARED ENERGY.': '共享的能量。',
  'Four sports, one family. However you like to move, there is a crew here waiting to move with you.': '四项运动，一个大家庭。无论你喜欢怎么动，这里都有一群伙伴等着与你同行。',
  'Meet the clubs': '认识各个社团',
  'JustIn Sports Community': 'JustIn Sports 社群',
  'Four sports. One family.': '四项运动，一个大家庭。',
  'FIND YOUR': '找到你的',
  'CREW.': '伙伴。',
  'Every club has its own rhythm, its own people and its own story. Pick one — or try them all.': '每个社团都有自己的节奏、自己的伙伴和自己的故事。选一个——或者全部试试。',
  'JustIn Sports community': 'JustIn Sports 社群',
  'Ready when you are': '随时准备欢迎你',
  'YOUR CREW IS': '你的伙伴在',
  'WAITING.': '等你。',
  'Back to home': '返回首页',
  'Open menu': '打开菜单',
  'Close menu': '关闭菜单',
  'More than a sport. A community.': '不只是运动，更是一个社群。',
  'All rights reserved.': '版权所有。',
  'Built on movement. Brought together by people.': '因运动而生，因人而聚。',
  // Movement strip
  'MOVE TOGETHER': '一起动起来',
  'GROW TOGETHER': '一起成长',
  'FIND YOUR PEOPLE': '找到你的伙伴',
  'JUSTIN SPORTS': 'JUSTIN SPORTS',
  'COURTESY': '礼仪',
  'INTEGRITY': '廉耻',
  'PERSEVERANCE': '忍耐',
  'SELF-CONTROL': '克己',
  'INDOMITABLE SPIRIT': '百折不屈',
  // Home hero
  'JUSTIN SPORTS · YOUR SPORT. YOUR PEOPLE.': 'JUSTIN SPORTS · 你的运动，你的伙伴。',
  'More than training. More than a club.': '不只是训练，不只是一个俱乐部。',
  'A community that moves with you.': '一个与你同行的社群。',
  'Explore the academy': '探索学院',
  'Different sports. One shared spirit.': '不同的运动，同一种精神。',
  'KEEP MOVING': '继续前进',
  'FOUR SPORTS.': '四项运动。',
  'ONE FAMILY.': '一个大家庭。',
  "Whatever moves you, there's a place for you here.": '无论你热爱什么，这里都有你的位置。',
  "Find your sport. Meet your people. Let's go.": '找到你的运动，遇见你的伙伴，出发吧。',
  'It starts with showing up': '一切从到场开始',
  'YOUR NEXT CHAPTER': '你的下一章',
  'STARTS HERE.': '从这里开始。',
  "Let's move together": '一起动起来',
  // Community section
  'The JustIn spirit': 'JustIn 精神',
  'MORE THAN A SPORT.': '不只是运动。',
  'A SENSE OF BELONGING.': '更是一种归属感。',
  'We believe the best part of sport is the people you share it with. From your first kick to your next finish line, JustIn Sports brings us together to move, connect and grow.': '我们相信，运动最美好的部分是一起分享的人。从你的第一次踢腿到下一个终点线，JustIn Sports 让我们一起运动、交流、成长。',
  'Find your people': '找到你的伙伴',
  'Different backgrounds. Shared passions. Real connections.': '不同的背景，相同的热爱，真实的连接。',
  'Bring your energy': '带上你的活力',
  'Start where you are. Move at your pace. Make it yours.': '从你现在开始，按你的节奏，走出你的路。',
  'Grow with us': '与我们一起成长',
  'Every small step counts. Every shared win matters.': '每一小步都算数，每一次共同的胜利都值得庆祝。',
  'More than sport': '超越运动',
  'The friendships stay long after the session ends.': '训练结束后，友谊依然长存。',
  // Clubs
  'Taekwondo': '跆拳道',
  'Running': '跑步',
  'Badminton': '羽毛球',
  'Fitness': '健身',
  'Kheow Bin Taekwondo Academy': 'Kheow Bin 跆拳道学院',
  'JustIn Running Club': 'JustIn 跑步俱乐部',
  'JustIn Badminton Club': 'JustIn 羽毛球俱乐部',
  'JustIn Fitness Club': 'JustIn 健身俱乐部',
  'The academy': '学院',
  'The run crew': '跑团',
  'The court crew': '球场伙伴',
  'The strong crew': '力量伙伴',
  'Small steps. Stronger futures.': '小步伐，更强的未来。',
  'Your pace. Our people.': '你的节奏，我们的伙伴。',
  'Good rallies. Better company.': '精彩回合，更棒的陪伴。',
  'Stronger together. Always.': '一起变强，始终如一。',
  'A place for young minds to grow and young athletes to shine. Discover Taekwondo training for children and teenagers aged 5–18.': '让年轻的心智成长，让年轻的运动员闪耀。为 5–18 岁的儿童与青少年提供跆拳道训练。',
  'First kilometre or next personal best. Find your rhythm, share the road and make every run about more than the finish line.': '无论是第一公里还是下一个个人最佳。找到你的节奏，分享这条路上的一切，让每一次跑步都超越终点线。',
  'Come for the rallies. Stay for the people. A community brought together by a love of the game, on and off the court.': '为回合而来，为伙伴而留。一个因热爱这项运动而相聚的社群，无论场上场下。',
  'More than reps and sets. Find people who lift you up, celebrate your progress and make showing up the best part of your day.': '不只是次数和组数。找到为你加油、庆祝你进步的人，让每一次到场都成为一天中最美好的时光。',
  'Discipline meets possibility': '纪律遇见可能',
  'Different paces. One crew.': '不同的配速，同一个团队。',
  'Meet you on the court': '球场上见',
  'Your effort. Our energy.': '你的努力，我们的能量。',
  // Club pages
  'Explore our training': '探索我们的训练',
  'Discover the club': '了解俱乐部',
  'All communities': '所有社群',
  'ONE COMMUNITY. SHARED ENERGY.': '一个社群，共同的能量。',
  'Our training programmes': '我们的训练项目',
  'What brings us together': '让我们相聚的原因',
  'START SMALL.': '从小开始。',
  'GROW STRONG.': '茁壮成长。',
  'YOUR SPORT.': '你的运动。',
  'YOUR PEOPLE.': '你的伙伴。',
  'CHILDREN & TEENAGERS · AGES 5–18': '儿童与青少年 · 5–18 岁',
  'Building discipline, confidence and a love of movement through Taekwondo.': '通过跆拳道培养纪律、自信和对运动的热爱。',
  'A shared passion is just the start. Show up for the sport and find a community to call your own.': '共同的热爱只是开始。为运动而来，找到属于你的社群。',
  'From the community': '来自社群',
  'CAUGHT IN': '精彩',
  'ACTION.': '瞬间。',
  'Real training, real people. A glimpse of what it looks like to show up and move with us.': '真实的训练，真实的人。一窥与我们一起运动的模样。',
  'The spirit behind the sport': '运动背后的精神',
  'THE FIVE': '五大',
  'TENETS.': '精神。',
  'Read the five tenets': '了解五大精神',
  'Keep exploring': '继续探索',
  'ONE COMMUNITY.': '一个社群。',
  'Find your next sport': '找到你的下一项运动',
  // Programmes
  'Basic': '基础',
  'Poomsae': '品势',
  'Kyorugi': '竞技',
  'Build a strong foundation with stances, kicks, blocks and the values of Taekwondo.': '通过站姿、踢腿、格挡和跆拳道价值观打下坚实基础。',
  'Find focus, balance and precision through the art of structured movement.': '通过有结构的套路动作，培养专注、平衡与精准。',
  'Develop timing, footwork and confidence through controlled sparring practice.': '通过有控制的对练，培养时机感、步法和自信。',
  'Grow stronger with age-appropriate conditioning, coordination and mobility.': '通过适合年龄的体能、协调性和灵活性训练变得更强。',
  'Social runs': '社交跑',
  'Easy conversations, shared kilometres and a crew to keep you moving.': '轻松的交谈、共同的里程，还有一支让你不断前进的队伍。',
  'Start running': '开始跑步',
  'Build confidence and find a comfortable rhythm, one step at a time.': '一步一步建立自信，找到舒适的节奏。',
  'Go further': '跑得更远',
  'Share your goals and enjoy the journey towards a stronger, longer run.': '分享你的目标，享受通往更强、更远跑步的旅程。',
  'Cool down': '放松恢复',
  'Take time to recover, reconnect and celebrate showing up together.': '花时间恢复、重新连接，庆祝每一次的相聚。',
  'Social play': '社交球局',
  'Connect with fellow players over friendly games and good rallies.': '在友好的比赛和精彩的回合中结识球友。',
  'The basics': '基础入门',
  'Explore grip, footwork and shots as you find your confidence on court.': '学习握拍、步法和击球，在球场上建立自信。',
  'Doubles': '双打',
  'Team up, build connections and share the fun on both sides of the net.': '组队搭档，建立默契，在球网两侧分享乐趣。',
  'Game on': '开赛',
  'Challenge each other with friendly matches and a community-first spirit.': '以友谊赛互相切磋，秉持社群第一的精神。',
  'Strength': '力量',
  'Build a stronger foundation and support each other through every rep.': '打下更强的基础，每一次重复都互相支持。',
  'Conditioning': '体能',
  'Bring your energy to movement that challenges and connects the group.': '把你的能量带入既具挑战又连接彼此的训练。',
  'Mobility': '灵活性',
  'Make space for better movement, balance and an active everyday life.': '为更好的动作、平衡和积极的日常生活创造空间。',
  'Community': '社群',
  'Share the effort, celebrate small wins and keep each other motivated.': '分享努力，庆祝小胜利，互相激励。',
  // Ambassador
  'Our Star': '我们的明星',
  'BRAND AMBASSADOR': '品牌代言人',
  '"Movement is not defined by one court or one arena. It is the mindset to keep pushing forward, to inspire every player to find their greatness."': '“运动不被一个球场或一个赛场定义。它是一种不断前进的心态，激励每一位运动员找到自己的伟大。”',
  'View full album': '查看完整相册',
  'Discipline, power and grace. Lin Yu carries the spirit of the dojang into everything she does.': '纪律、力量与优雅。林雨把道场精神融入她做的每一件事。',
  'Explosive smashes, fearless defence and a smile between rallies. This is how Lin Yu plays.': '爆发力十足的扣杀、无畏的防守，还有回合之间的微笑。这就是林雨的球风。',
  'Every stride is a promise to herself. Lin Yu runs with joy, from sunrise riversides to the track at dusk.': '每一步都是对自己的承诺。从清晨的河畔到黄昏的跑道，林雨快乐地奔跑。',
  'Strength built rep by rep. Lin Yu trains hard, recovers well and makes every session count.': '力量来自每一次重复。林雨认真训练、好好恢复，让每一堂课都有意义。',
  // Album
  'Official Album': '官方相册',
  'PHOTOS': '张照片',
  'All': '全部',
  'Lifestyle': '生活风',
  'Others': '其他',
  // Tenets page
  'The spirit of Taekwondo': '跆拳道精神',
  'Taekwondo is more than kicks, belts and bouts. These five principles shape how we train, how we treat each other and who we become — on the mat and well beyond it.': '跆拳道不只是踢腿、腰带和比赛。这五项原则塑造了我们如何训练、如何对待彼此，以及我们成为什么样的人——无论在垫子上还是生活中。',
  'Meet the tenets': '认识五大精神',
  'Back to the academy': '返回学院',
  'What we stand for': '我们的信念',
  'Five principles, practised every session. They are the reason we bow in, and the reason we keep showing up.': '五项原则，每堂课都在践行。它们是我们行礼的原因，也是我们坚持到场的原因。',
  'Train with us': '与我们一起训练',
  'LIVE THE': '践行',
  'Respect for your instructors, your training partners and everyone around you — good manners and humility, inside the dojang and outside it.': '尊重你的教练、训练伙伴和身边的每一个人——无论道场内外，都保持礼貌与谦逊。',
  'A strong sense of right and wrong. Being honest with yourself and others, owning your mistakes and keeping your principles when no one is watching.': '强烈的是非观。对自己和他人诚实，勇于承认错误，在无人注视时也坚守原则。',
  'The will to keep going. Staying patient and steady when the training gets hard and progress feels slow.': '坚持下去的意志。当训练变得艰难、进步看似缓慢时，依然保持耐心与稳定。',
  'Command of your body, your emotions and your thoughts. Discipline over impulse, so that skill is never misused.': '掌控自己的身体、情绪和思想。以纪律克制冲动，让技艺永不被滥用。',
  'Courage that does not break. Standing up for what is right with confidence and refusing to be intimidated.': '不屈不挠的勇气。自信地为正确的事挺身而出，绝不畏惧退缩。',
  // Join form
  'Join us now': '立即加入我们',
  'JOIN THE COMMUNITY.': '加入社群。',
  'Find your people. Start your next chapter.': '找到你的伙伴，开启你的下一章。',
  'Sport': '运动项目',
  'Parent / guardian name': '家长 / 监护人姓名',
  'Full name': '姓名',
  'Email': '电子邮箱',
  'Phone / WhatsApp': '电话 / WhatsApp',
  'Participant age': '学员年龄',
  'Programme': '训练项目',
  'Notes': '备注',
  '(optional)': '（选填）',
  'I agree to be contacted by JustIn Sports about my registration.': '我同意 JustIn Sports 就我的报名与我联系。',
  'Submitting…': '提交中…',
  'Send registration': '提交报名',
  'YOU’RE ON THE LIST.': '报名成功。',
  'Your interest has been registered with JustIn Sports.': '你的报名已提交给 JustIn Sports。',
  'Please check your details.': '请检查你填写的信息。',
  'Your registration could not be saved. Please try again.': '报名未能保存，请重试。',
  // Photo captions
  'Signature look': '标志性造型',
  'Focused & free': '专注而自在',
  'Off-duty energy': '场下活力',
  'Always ready': '时刻准备',
  'Pink rally': '粉色回合',
  'Pink guard': '粉色踢腿架势',
  'Pink fashion kick': '粉色时尚踢腿',
  'Pink guard (draft)': '粉色踢腿架势（备选）',
  'Pink kick, white shorts (draft)': '粉色踢腿·白色打底裤（备选）',
  'Pink forehand': '粉色正手击球',
  'Pink track run': '粉色跑道慢跑',
  'Pink dumbbell curls': '粉色哑铃弯举',
  'Poomsae stance': '品势站姿',
  'High side kick': '高位侧踢',
  'Sparring guard': '实战架势',
  'Dobok, draped': '披着道服',
  'Black belt style': '黑带风采',
  'Open dobok': '敞开道服',
  'Night court': '夜晚球场',
  'Vertical kick': '垂直踢腿',
  'White skirt split': '白裙劈叉',
  'Jump smash': '跃起扣杀',
  'Net-front rescue': '网前救球',
  'Airborne smash': '腾空扣杀',
  'Courtside': '场边',
  'Between games': '比赛间隙',
  'Bench break': '长椅小憩',
  'Courtside glance': '场边回眸',
  'Gallery view': '画廊视角',
  'Riverside run': '河畔奔跑',
  'Track start': '跑道起跑',
  'Morning stretch': '晨间拉伸',
  'Skirt run': '短裙跑步',
  'Heavy squat': '大重量深蹲',
  'Dumbbell work': '哑铃训练',
  'Battle ropes': '战绳',
  'Overhead press': '过头推举',
  'Bench row': '长凳划船',
  'Deadlift': '硬拉',
  'Backhand clear': '反手高远球',
  'Dobok, draped (draft)': '披着道服（备选）',
  'Night field (draft)': '夜晚球场（备选）',
  'Courtside dobok (draft)': '场边道服（备选）',
  'Dojang guard (draft)': '道馆架势（备选）',
  'Cropped dobok (draft)': '短版道服（备选）',
  'Full dobok, night field (draft)': '长版道服·夜晚球场（备选）',
  'Sunset gym crop (draft)': '夕阳健身房（备选）',
  'Dojang smile (draft)': '道馆微笑（备选）',
  'Night city run (extra)': '城市夜跑（额外）',
  'Skirt squat (extra)': '短裙深蹲（额外）',
  'Bent-over row (extra)': '俯身划船（额外）',
  'Bent-over row, bench take (extra)': '俯身划船·长凳版（额外）',
  'Deadlift (draft)': '硬拉（备选）',
  'Deadlift, blue take (draft)': '硬拉·蓝衣版（备选）',
  'Deadlift, side glance (draft)': '硬拉·侧脸版（备选）',
  // Album pagination
  'Photos per page': '每页张数',
  'Previous page': '上一页',
  'Next page': '下一页',
  'Page': '第',
};

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (en: string) => string }>({
  lang: 'en',
  setLang: () => undefined,
  t: (en) => en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => {
    const saved = window.localStorage.getItem('justin-lang');
    if (saved === 'zh' || saved === 'en') setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem('justin-lang', l);
  };
  const t = (en: string) => (lang === 'zh' ? (zh[en] ?? en) : en);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <button
      type="button"
      className={className ?? 'lang-toggle'}
      aria-label={lang === 'en' ? 'Switch to Chinese' : 'Switch to English'}
      onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
    >
      <span className={lang === 'en' ? 'is-active' : ''}>EN</span>
      <span aria-hidden="true">/</span>
      <span className={lang === 'zh' ? 'is-active' : ''}>中</span>
    </button>
  );
}

import { z } from 'zod';
import type { Choice } from '@/lib/event-options';

const c = (id: string, en: string, zh: string): Choice => ({ id, en, zh });

/** What kind of lesson this is. */
export const classTypes: Choice[] = [c('group', 'Group class', '小班团课'), c('private', '1-on-1 private', '一对一私教'), c('semi', 'Small group / Semi-private (2–4)', '2–4 人精品小课'), c('trial', 'Trial / Intro class', '新手体验课'), c('workshop', 'Workshop / Clinic', '专项技术提升班')];
/** How the student pays for one session. Credit deduction is recorded on the class; the host settles credits by hand until a package system exists. */
export const classPayModes: Choice[] = [c('dropin', 'Drop-in / per session', '单次按节付费'), c('trial', 'Free trial', '免费体验课'), c('credit', 'Credit / package deduction', '课时包扣次')];
export const classDurations = [45, 60, 90, 120] as const;
export const classAgeGroups: Choice[] = [c('kids', 'Kids (5–12)', '儿童 (5–12 岁)'), c('teen', 'Teens (13–17)', '青少年 (13–17 岁)')];

export const classSchema = z.object({
  instructor: z.string().trim().max(80).optional(),
  instructorTitle: z.string().trim().max(80).optional(),
  classType: z.enum(['group', 'private', 'semi', 'trial', 'workshop']),
  pay: z.enum(['dropin', 'trial', 'credit']),
  minStudents: z.number().int().min(1).max(500).optional(),
  focus: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  provided: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  bring: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
});
export type ClassInfo = z.output<typeof classSchema>;

type Pair = readonly [string, string];
/** Teaching-focus quick tags per sport. Hosts can always add their own. */
export const classFocus: Record<string, Pair[]> = {
  'taekwondo': [['Basic Kicks', '基础腿法'], ['Poomsae', '品势套路'], ['Kyorugi / Sparring', '竞技实战'], ['Grading Prep', '考级冲刺'], ['Self-Defense', '防身术'], ['Pad Work & Conditioning', '踢靶与体能']],
  'badminton': [['Footwork', '步法基础'], ['Strokes & Clears', '高远球与发力'], ['Net Play & Drop', '网前与吊球'], ['Smash & Defense', '杀球与防守'], ['Multi-ball Drills', '多球喂球'], ['Doubles Tactics', '双打轮转战术']],
  'running': [['Running Form & Posture', '跑姿纠正'], ['Speed & Interval', '速度与间歇'], ['Endurance Building', '有氧耐力'], ['Marathon / Half-M Prep', '马拉松备赛'], ['Runner Strength & Mobility', '跑者核心与防伤']],
  'cycling': [['Bike Handling & Safety', '控车与安全技巧'], ['Peloton & Drafting', '集团跟骑破风'], ['Climbing Technique', '爬坡发力'], ['Cadence & Endurance', '踏频与耐力'], ['Indoor Spin / HIIT', '室内单车燃脂']],
  'fitness': [['Strength & Lifting', '力量举铁'], ['HIIT & Fat Burn', '高强度燃脂'], ['HYROX / Functional Prep', '功能性体能'], ['Core & Stability', '核心稳定'], ['Mobility & Stretching', '柔韧拉伸与恢复']],
  'pickleball': [['Rules & Beginner Intro', '规则与零基础入门'], ['Dinking & Kitchen', '网前小球控制'], ['Third Shot Drop', '第三拍吊球'], ['Serve & Return', '发球与接发'], ['Doubles Strategy', '双打站位与配合']],
  'tennis': [['Forehand & Backhand', '正反手底线'], ['Serve & Volley', '发球与网前截击'], ['Footwork & Consistency', '步法与多拍相持'], ['Match Play Tactics', '实战战术'], ['Cardio Tennis', '有氧网球']],
  'table-tennis': [['Grip & Basic Strokes', '握拍与攻球基础'], ['Spin & Loop', '弧圈球与旋转控制'], ['Serve & Receive', '发球与接发球'], ['Multi-ball Footwork', '多球步法训练']],
  'squash': [['Straight Drives & Length', '直线球与长度控制'], ['Ghosting & Court Movement', '米字步法'], ['Volley & Boast', '截击与侧墙球'], ['Conditioning & Solo Drills', '体能与单人控球']],
  'football': [['First Touch & Passing', '停球与传接球'], ['Dribbling & Ball Control', '盘带与控球'], ['Shooting & Finishing', '射门终结'], ['Tactical Positioning', '战术跑位'], ['Goalkeeper Training', '守门员专项']],
  'futsal': [['Sole Control & Close Dribbling', '脚底控球与小范围过人'], ['Quick Passing & Rotation', '快速传切轮转'], ['Set Pieces & Finishing', '定位球与射门'], ['Defensive Pressing', '紧逼防守']],
  'basketball': [['Ball Handling & Dribbling', '运球与控球'], ['Shooting Mechanics', '投篮姿势与命中率'], ['Finishing & Layups', '突破上篮'], ['Defense & Footwork', '防守滑步与脚步'], ['3x3 / 5v5 Tactics', '半场/全场战术']],
  'volleyball': [['Passing & Digging', '垫球与防守起球'], ['Setting & Ball Control', '二传传球'], ['Spiking & Approach', '扣球助跑与挥臂'], ['Serving', '发球专项'], ['Team Rotation', '团队轮转配合']],
  'boxing': [['Stance & Footwork', '站架与步法移动'], ['Jab, Cross & Combos', '基础拳法与组合拳'], ['Defense & Head Movement', '防守与摇闪'], ['Pad Work & Heavy Bag', '手靶与沙袋'], ['Technical Sparring', '技术条件实战']],
  'muay-thai': [['8-Limbs Basics', '拳腿肘膝基础'], ['Roundhouse Kick & Teep', '扫踢与正蹬'], ['Clinch & Knees', '内围缠抱与顶膝'], ['Pad Work & Conditioning', '泰靶与体能'], ['Sparring Drills', '实战攻防演练']],
  'karate': [['Kihon', '基本功'], ['Kata', '型/套路'], ['Kumite', '组手实战'], ['Bunkai', '招式拆解应用'], ['Grading Prep', '考级准备']],
  'yoga': [['Beginner Alignment', '零基础正位入门'], ['Vinyasa Flow', '流瑜伽'], ['Yin & Restorative', '阴瑜伽与深度放松'], ['Flexibility & Backbends', '开肩开髋与后弯'], ['Breathwork & Meditation', '呼吸法与冥想']],
  'pilates': [['Core Activation', '深层核心激活'], ['Posture & Spine Alignment', '体态纠正与脊柱灵活'], ['Reformer Basics', '核心床基础'], ['Glutes & Toning', '臀腿塑形'], ['Pre/Postnatal Recovery', '产前产后修复']],
  'dance': [['Groove & Foundation', '律动与基本功'], ['Choreography', '成品舞/编舞教学'], ['K-Pop Cover', '韩舞翻跳'], ['Musicality & Freestyle', '乐感与即兴'], ['Isolation & Body Control', '身体控制']],
  'swimming': [['Water Confidence & Breathing', '水性与换气入门'], ['Freestyle Technique', '自由泳技术'], ['Breaststroke / Backstroke / Butterfly', '蛙/仰/蝶泳专项'], ['Starts & Turns', '出发与转身'], ['Endurance & Lap Training', '耐力与长距离']],
  'triathlon': [['Brick Workout', '骑跑换项训练'], ['Transition Speed', 'T1/T2 换项区技巧'], ['Open Water Sighting', '公开水域定位'], ['Pacing & Nutrition', '长距离配速与补给']],
  'climbing': [['Bouldering Basics & Safety', '抱石入门与安全落垫'], ['Footwork & Body Positioning', '踩点与重心转移'], ['Overhang & Core Tension', '仰角与核心张力'], ['Belay & Top Rope Certification', '保护技术与顶绳']],
  'hiking': [['Uphill & Downhill Technique', '上下坡省力技巧'], ['Trekking Pole Usage', '登山杖使用'], ['Endurance & Pacing', '长距离体能分配'], ['Trail Safety & Navigation', '户外安全与路线识别']],
  'golf': [['Grip, Stance & Full Swing', '握杆站位与全挥杆'], ['Short Game & Pitching', '短杆切滚球'], ['Putting Mechanics', '推杆精准度'], ['Bunker Shots', '沙坑救球'], ['Course Management', '下场策略']],
  'skateboarding': [['Balance & Pushing', '平衡与滑行入门'], ['Tic-Tac & Kickturns', '荡板与压板转向'], ['Ollie & Flatground Tricks', '豚跳与平地招式'], ['Transition & Bowl Riding', '弧面与碗池滑行']],
};

const G = (provided: Pair[], bring: Pair[]) => ({ provided, bring });
const mat: Pair = ['Mats', '地垫']; const water: Pair = ['Water bottle', '水壶']; const towel: Pair = ['Towel', '毛巾'];
const wear: Pair = ['Sportswear', '运动服'];
/** Equipment quick tags per sport: what the coach / venue supplies and what students bring. Core six follow the product brief; the rest are proposed. */
export const classGear: Record<string, { provided: Pair[]; bring: Pair[] }> = {
  taekwondo: G([['Kick pads', '脚靶'], mat], [['Dobok', '道服'], ['Sparring gear', '护具'], water]),
  badminton: G([['Shuttlecocks', '练习用球'], ['Loaner racket', '可借球拍']], [['Racket', '球拍'], ['Non-marking shoes', '无痕鞋'], water]),
  running: G([['Cones & drill gear', '敏捷器材'], ['Hydration', '补水']], [['Running shoes', '跑鞋'], ['Sports watch', '运动手表']]),
  cycling: G([['Spin bike (indoor studios)', '动感单车 (室内)']], [['Road / MTB bike', '自备车辆'], ['Helmet', '头盔'], ['Lights', '车灯']]),
  fitness: G([['Gym weights', '器械哑铃'], ['Yoga mats', '瑜伽垫']], [['Training shoes', '训练鞋'], ['Towel & water', '毛巾水壶']]),
  pickleball: G([['Pickleballs', '训练球'], ['Loaner paddle', '可借球拍']], [['Paddle', '匹克球拍'], ['Court shoes', '场地鞋']]),
  tennis: G([['Balls', '练习用球'], ['Loaner racket', '可借球拍']], [['Racket', '球拍'], ['Court shoes', '场地鞋'], water]),
  'table-tennis': G([['Balls', '练习用球'], ['Loaner bats', '可借球拍']], [['Own bat', '自备球拍'], ['Indoor shoes', '室内鞋']]),
  squash: G([['Balls', '练习用球'], ['Loaner racket', '可借球拍']], [['Racket', '球拍'], ['Eye protection', '护目镜'], ['Court shoes', '场地鞋']]),
  football: G([['Balls', '足球'], ['Cones & bibs', '标志桶与分队服']], [['Boots', '球鞋'], ['Shin guards', '护腿板'], water]),
  futsal: G([['Futsal balls', '五人制用球'], ['Bibs', '分队服']], [['Futsal shoes', '五人制球鞋'], ['Shin guards', '护腿板']]),
  basketball: G([['Basketballs', '篮球'], ['Cones', '标志桶']], [['Basketball shoes', '篮球鞋'], water]),
  volleyball: G([['Volleyballs', '排球'], ['Net setup', '球网']], [['Knee pads', '护膝'], ['Court shoes', '场地鞋']]),
  boxing: G([['Pads & heavy bags', '手靶与沙袋']], [['Gloves', '拳套'], ['Hand wraps', '绷带'], ['Mouthguard', '护齿']]),
  'muay-thai': G([['Thai pads', '泰靶'], ['Heavy bags', '沙袋']], [['Gloves', '拳套'], ['Shin guards', '护胫'], ['Mouthguard', '护齿']]),
  karate: G([['Pads & shields', '靶具'], mat], [['Gi (uniform)', '空手道服'], ['Belt', '腰带'], ['Sparring gear', '护具']]),
  yoga: G([['Props (blocks, straps)', '瑜伽砖与伸展带'], ['Mats (loan)', '可借瑜伽垫']], [['Own mat', '自备瑜伽垫'], towel, water]),
  pilates: G([['Reformers / mats', '核心床 / 地垫'], ['Small props', '小器械']], [['Grip socks', '防滑袜'], towel]),
  dance: G([['Sound system', '音响']], [['Dance shoes / sneakers', '舞鞋 / 运动鞋'], wear, water]),
  swimming: G([['Kickboards & pull buoys', '浮板与夹腿浮球']], [['Swimsuit', '泳衣'], ['Swim cap', '泳帽'], ['Goggles', '泳镜'], towel]),
  triathlon: G([['Transition area', '换项区'], ['Hydration', '补水']], [['Bike & helmet', '单车与头盔'], ['Running shoes', '跑鞋'], ['Swimwear & goggles', '泳衣与泳镜']]),
  climbing: G([['Harness & shoes (rental)', '安全带与攀岩鞋 (租借)'], ['Crash mats', '落垫']], [['Chalk bag', '镁粉袋'], wear]),
  hiking: G([['Route guide', '领队带路'], ['First-aid kit', '急救包']], [['Hiking shoes', '登山鞋'], ['Trekking poles', '登山杖'], water]),
  golf: G([['Practice balls', '练习球'], ['Loaner clubs', '可借球杆']], [['Own clubs', '自备球杆'], ['Golf shoes & glove', '球鞋与手套']]),
  skateboarding: G([['Loaner boards', '可借滑板'], ['Cones', '标志桶']], [['Helmet', '头盔'], ['Pads', '护具'], ['Skate shoes', '滑板鞋']]),
};

const generic = G([[ 'Training equipment', '教学器材' ]], [wear, water]);
export const classFocusFor = (sport: string): Pair[] => classFocus[sport] ?? [];
export const classGearFor = (sport: string) => classGear[sport] ?? generic;
/** Quick tags are stored by their English name; the page shows the Chinese name when it knows it. */
export const tagText = (list: Pair[], value: string, zh: boolean) => { const hit = list.find(p => p[0] === value); return hit ? (zh ? hit[1] : hit[0]) : value; };
export const classSpotsLabel = (taken: number, spots: number, zh: boolean) => zh ? `${taken} / ${spots} 位学员已报名` : `${taken} / ${spots} students enrolled`;

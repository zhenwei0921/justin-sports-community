import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useLang } from '@/lib/i18n';
import type { Post } from '@/lib/members';
import { matchesLocation } from '@/lib/geo';
import { listedInCategory } from '@/lib/posts';

export const communityCategories = ['All', 'Training', 'Nutrition', 'Gear Review', 'Recovery', 'Lifestyle', 'AI Ambassador'] as const;
export type CommunityCategory = typeof communityCategories[number];
export type CommunityTab = 'Explore' | 'Following' | 'Clubs' | 'Nearby';
export const DEFAULT_COMMUNITY_TAB: CommunityTab = 'Explore';
export type PostTag = { kind: 'product' | 'event' | 'merchant' | 'recap' | 'reel' | 'bg'; id: string };
export type CommunityPreferences = { interests: string[]; city: string; category: string; sport: string; sort: 'interests' | 'popular' | 'latest'; clubIds?: string[] };
export function selectCommunityPosts(posts: Post[], tab: CommunityTab, followed: string[], preferences: CommunityPreferences) {
  const filtered = posts.filter(p => (tab !== 'Following' || followed.includes(p.memberId)) &&
    matchesLocation(p.region, preferences.city) &&
    (tab !== 'Clubs' || (preferences.clubIds ?? []).includes(p.memberId)) &&
    listedInCategory(p, preferences.category) &&
    (!preferences.sport || p.sport === preferences.sport));
  const score = (p: Post) => (preferences.interests.includes(p.sport) ? 3 : 0) + (preferences.interests.includes(p.category ?? '') ? 3 : 0);
  if (preferences.sort === 'latest') return [...filtered].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return [...filtered].sort((a, b) => preferences.sort === 'popular' ? b.likes - a.likes : score(b) - score(a) || b.likes - a.likes);
}
/** When the member has not picked interests, learn them from the sports/categories of posts they liked or saved and of members they follow. */
export function inferInterests(posts: Post[], followed: string[], engagedIds: string[]): string[] {
  const weight = new Map<string, number>();
  const bump = (key: string | undefined, n: number) => { if (key) weight.set(key, (weight.get(key) ?? 0) + n); };
  for (const p of posts) {
    const n = (engagedIds.includes(p.id) ? 3 : 0) + (followed.includes(p.memberId) ? 1 : 0);
    if (!n) continue;
    bump(p.sport, n); bump(p.category, n);
  }
  return [...weight.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
}
export const communityPostSchema = z.object({
  text: z.string().trim().max(1500),
  photos: z.array(z.string()).max(20),
  video: z.string().optional(),
}).refine(p => Boolean(p.text || p.photos.length || p.video), 'Add text, photos or a video.');

export type PostInteraction = { liked?: boolean; saved?: boolean; comments?: { name: string; text: string }[] };
export function useDeviceState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const load = () => { try { const stored = localStorage.getItem(key); setValue(stored ? JSON.parse(stored) as T : initial); } catch { setValue(initial); } };
    load();
    window.addEventListener('justin-social', load);
    return () => window.removeEventListener('justin-social', load);
  }, [key]);
  function update(next: T) {
    localStorage.setItem(key, JSON.stringify(next));
    setValue(next);
    window.dispatchEvent(new Event('justin-social'));
  }
  return [value, update] as const;
}
const words: Record<string, string> = {
  'Sports profile': '运动履历', 'Venue profile': '场馆资料', 'Edit details': '编辑详情', 'Set up details': '填写详情', 'Fill in your sports profile so others know what you play and where.': '填写你的运动履历，让大家知道你玩什么、在哪里玩。', 'No details added yet.': '暂未添加详情。', 'Sports': '运动项目', 'Level': '水平', 'Venues': '场馆', 'Home courts': '常去球馆', 'Usually active': '常出没时间', 'Story': '故事介绍', 'Experience': '经历', 'Achievements': '战绩荣誉', 'Gear': '装备', 'Location & hours': '地点与营业时间', 'Facilities': '设施', 'Venue layout': '场馆布局', 'Class schedule': '课程时间表', 'Price list': '价格表', 'Coaching team': '教练团队', 'Star players': '明星球员', 'Website & social': '网站与社交', 'Website': '官网', 'Show on profile': '在主页显示', 'Add row': '添加一行', 'Add': '添加', 'Sport tags': '运动标签', 'Beginner': '初学', 'Intermediate': '中级', 'Advanced': '高级', 'Professional / Coach': '专业 / 教练', 'Athlete story': '运动员故事', 'Coach profile': '教练介绍', 'Weekend player': '周末玩家', 'Club introduction': '俱乐部介绍', 'Academy programme': '学院课程', 'Tell your story, background and experience…': '写下你的故事、背景和经验…', 'Role or team': '角色或队伍', 'Club / organisation': '俱乐部 / 机构', 'Years': '年份', 'Achievement': '成就', 'Year': '年份', 'Address': '地址', 'Opening hours': '营业时间', 'Days': '日期', 'Hours': '时间', 'Class': '课程', 'Day & time': '日期与时间', 'Level / ages': '水平 / 年龄', 'Item': '项目', 'Price': '价格', 'Name': '名字', 'Title & experience': '头衔与资历', 'Highlight': '亮点', 'Save details': '保存详情', 'Usually active, e.g. Weekend mornings': '常出没时间，例如：周末早上', 'Describe the floor plan. Add layout and venue photos in the album below.': '描述场地布局，可在下方相册添加布局图与场馆照片。', 'Sessions': '场次', 'No followers yet.': '还没有粉丝。', 'Not following anyone yet.': '还没有关注任何人。', 'Academy': '学院', 'Club': '俱乐部', 'Edit': '编辑', 'Cancel': '取消',
  'Academies': '学院', 'No academies yet.': '暂无学院。', 'Manage': '管理',
  'Publish': '发布', 'Saved': '收藏', 'No saved posts yet.': '暂时没有收藏。', 'Loading…': '加载中…', 'Could not publish. Please try again.': '无法发布，请重试。',
  'Community': '广场', 'Club Community': '俱乐部社群', 'Following': '关注', 'Explore': '探索', 'Nearby': '同城', 'For you': '为你推荐', 'Danmaku': '弹幕', 'Landscape': '横屏', 'No nearby videos yet. Choose a city in Community or try For you.': '同城暂无视频，请在广场选择城市或看看推荐。',
  'Announcement': '公告', 'Club post': '俱乐部动态', 'Posted by': '发布人', 'Sign in to see your clubs': '登录后即可查看你加入的俱乐部', 'Sign in': '登录',
  'No club posts yet.': '你加入的俱乐部暂时没有动态。', 'Club announcements': '俱乐部公告', 'Forum': '论坛',
  'Training': '训练', 'Nutrition': '营养饮食', 'Gear Review': '装备评测', 'Recovery': '身体恢复', 'Lifestyle': '运动生活', 'AI Ambassador': 'AI 代言人',
  'Your interests': '你的兴趣', 'Interest-based': '兴趣推荐', 'Popular': '热门', 'Latest': '最新', 'Sort posts': '排序',
  'Create post': '发布动态', 'Create a local preview': '创建本地预览', 'Preview saved': '预览已保存',
  'Saved on this device only. Shared publishing starts with member login in Phase 4.': '仅保存在此设备。第四阶段会员登录开放后才能公开发布。',
  'Display name': '显示名称', 'Caption': '文字内容', 'Share a moment…': '分享运动生活…', 'Category': '分类', 'City': '城市',
  'Video': '视频', 'Back': '返回', 'Background music': '背景音乐', 'Quick tags': '快捷标签', 'Save preview': '保存预览',
  'Add text, photos or a video.': '请添加文字、照片或视频。', 'Could not save. Your device storage may be full.': '无法保存，设备存储可能已满。',
  'Processing…': '处理中…', 'Comments': '评论', 'Write a comment…': '写下评论…', 'Add comment': '发送评论',
  'No comments yet.': '还没有评论。', 'No posts here yet.': '这里暂时没有动态。', 'Find people': '发现伙伴',
  'Like': '点赞', 'Save': '收藏', 'Share': '分享', 'Link copied': '链接已复制', 'Copy this link': '复制此链接',
  'Local preview': '本地预览', 'Example post': '示范动态', 'Edit interests': '编辑兴趣', 'Filter': '筛选', 'Apply': '应用',
  'AI recommend': 'AI 推荐', 'My clubs': '我的社群', 'Joined communities': '已加入的社群', 'Recommended communities': '推荐加入的社群', 'You have not joined any community yet.': '你还没有加入任何社群。', 'No more communities to recommend.': '暂时没有更多推荐。', 'Tap AI recommend to personalise your feed': '点击「AI 推荐」，自动按你的喜好推荐帖子',
  'Sorted by your interests': '按你的兴趣排序',
  'Auto-sorted by what you like and follow': '已根据你的点赞和关注自动推荐',
  'Pick interests to personalise your feed': '选择兴趣后，帖子会自动按你的喜好推荐',
  'Pick topics and sports. Matching posts are recommended first.': '选择话题和运动，相关帖子会优先推荐',
  'Music unavailable': '音乐暂时无法播放', 'Playback unavailable': '视频暂时无法播放', 'Remove': '移除',
  'No videos yet.': '暂时没有视频。', 'Back to community': '返回广场', 'Videos': '视频',
  'Message': '私信', 'Messaging opens in Phase 4.': '私信将在第四阶段开放。', 'Entertainment': '娱乐',
  'Following count': '关注人数', 'Choose a tag': '选择标签', 'Photos': '照片',
  'JustIn Store': 'JustIn 商城', 'GEAR UP.': '装备就绪。', 'JOIN IN.': '一起加入。',
  'Event': '活动', 'Events': '活动', 'Feed': '动态', 'About': '关于', 'Album': '相册', 'Music': '音乐',
  'Followers': '粉丝', 'Follow': '关注', 'Unfollow': '取消关注', 'Clubs': '俱乐部', 'No events yet.': '暂时没有活动。',
  'Kuala Lumpur': '吉隆坡', 'Selangor': '雪兰莪', 'Penang': '槟城', 'Johor': '柔佛',
  'No posts yet.': '暂时没有动态。', 'No entertainment yet.': '暂时没有娱乐内容。', 'No clubs yet.': '暂时没有加入的俱乐部。',
  'Could not read this media.': '无法读取此媒体，请选择其他文件。', 'Add photos': '添加照片', 'Remove photo': '移除照片',
  'Training shirts, memberships and more from our clubs and academies. Sample prices — no real payments yet.': '探索俱乐部和学院的训练上衣、会员及更多商品。示范价格，暂不收取真实款项。',
};
export function useCommunityText() {
  const { lang, t } = useLang();
  return (text: string) => lang === 'zh' ? words[text] ?? t(text) : text;
}
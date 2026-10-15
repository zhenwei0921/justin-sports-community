import badmintonCover from '@/assets/lin-yu-song-badminton.jpg.asset.json';
import sweatCover from '@/assets/lin-yu-song-sweat.jpg.asset.json';

export const LIN_YU_MUSIC_MEMBER_ID = 'lin-yu';

export const linYuSongs = [
  {
    id: 'BziYC7g4dophmrYzSnSwvB',
    title: '羽球场的你',
    cover: badmintonCover.url,
    artist: '林雨',
    shareUrl: 'https://www.mureka.ai/song-detail/BziYC7g4dophmrYzSnSwvB?is_from_share=1',
  },
  {
    id: 'SNc33ZYJqvCrHNn3eC6TeL',
    title: '一起流汗',
    cover: sweatCover.url,
    artist: '林雨',
    shareUrl: 'https://www.mureka.ai/song-detail/SNc33ZYJqvCrHNn3eC6TeL?is_from_share=1',
  },
] as const;
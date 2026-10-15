import { describe, expect, it } from 'vitest';
import { LIN_YU_MUSIC_MEMBER_ID, linYuSongs } from '@/lib/music';

describe('Lin Yu featured music', () => {
  it('belongs to Lin Yu’s community profile', () => {
    expect(LIN_YU_MUSIC_MEMBER_ID).toBe('lin-yu');
  });
  it('features 羽球场的你 credited to 林雨 with the supplied song', () => {
    expect(linYuSongs[0]).toMatchObject({
      title: '羽球场的你', artist: '林雨',
      shareUrl: 'https://www.mureka.ai/song-detail/BziYC7g4dophmrYzSnSwvB?is_from_share=1',
    });
  });
  it('features 一起流汗 credited to 林雨 with the supplied song', () => {
    expect(linYuSongs[1]).toMatchObject({
      title: '一起流汗', artist: '林雨',
      shareUrl: 'https://www.mureka.ai/song-detail/SNc33ZYJqvCrHNn3eC6TeL?is_from_share=1',
    });
  });
});
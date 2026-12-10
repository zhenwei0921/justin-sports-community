// Global tiered location dictionary (area → country → city). Browser-safe; legacy Malaysian region strings map onto city ids.
export type GeoArea = 'Southeast Asia' | 'East Asia & Oceania' | 'Americas & Europe';
export type GeoCity = { id: string; country: string; name: string; zh: string; lat: number; lng: number; aliases: string[] };
export type GeoCountry = { code: string; name: string; zh: string; area: GeoArea; cities: GeoCity[] };

type Row = [id: string, name: string, zh: string, lat: number, lng: number, aliases?: string];
const c = (code: string, name: string, zh: string, area: GeoArea, rows: Row[]): GeoCountry => ({
  code, name, zh, area,
  cities: rows.map(([id, n, z, lat, lng, a]) => ({ id, country: code, name: n, zh: z, lat, lng, aliases: a ? a.split('|') : [] })),
});

export const geoCountries: GeoCountry[] = [
  c('MY', 'Malaysia', '马来西亚', 'Southeast Asia', [
    ['my-kl', 'Kuala Lumpur', '吉隆坡', 3.139, 101.687, 'KL|Cheras|Bangsar|Setapak|Mont Kiara|Bukit Jalil'],
    ['my-selangor', 'Selangor', '雪兰莪', 3.073, 101.518, 'PJ|Petaling Jaya|Subang|Shah Alam|Putrajaya|八打灵再也'],
    ['my-penang', 'Penang', '槟城', 5.414, 100.329, 'George Town|Bayan Lepas|槟岛'],
    ['my-johor', 'Johor', '柔佛', 1.492, 103.741, 'JB|Johor Bahru|新山'],
    ['my-perak', 'Perak', '霹雳', 4.597, 101.090, 'Ipoh|怡保'],
    ['my-sabah', 'Sabah', '沙巴', 5.980, 116.073, 'Kota Kinabalu|KK|亚庇'],
    ['my-sarawak', 'Sarawak', '砂拉越', 1.553, 110.359, 'Kuching|古晋'],
    ['my-melaka', 'Melaka', '马六甲', 2.189, 102.250, 'Malacca'],
  ]),
  c('SG', 'Singapore', '新加坡', 'Southeast Asia', [
    ['sg-central', 'Singapore Central', '新加坡中区', 1.290, 103.852, 'CBD|Orchard'],
    ['sg-east', 'Singapore East', '新加坡东区', 1.352, 103.944, 'Tampines|Bedok'],
    ['sg-west', 'Singapore West', '新加坡西区', 1.340, 103.706, 'Jurong'],
    ['sg-north', 'Singapore North', '新加坡北区', 1.436, 103.786, 'Woodlands'],
  ]),
  c('TH', 'Thailand', '泰国', 'Southeast Asia', [
    ['th-bangkok', 'Bangkok', '曼谷', 13.756, 100.502], ['th-chiangmai', 'Chiang Mai', '清迈', 18.788, 98.985], ['th-phuket', 'Phuket', '普吉', 7.880, 98.392],
  ]),
  c('ID', 'Indonesia', '印度尼西亚', 'Southeast Asia', [['id-jakarta', 'Jakarta', '雅加达', -6.208, 106.846], ['id-bali', 'Bali', '巴厘岛', -8.650, 115.216, 'Denpasar']]),
  c('VN', 'Vietnam', '越南', 'Southeast Asia', [['vn-hcmc', 'Ho Chi Minh City', '胡志明市', 10.823, 106.630, 'Saigon|HCMC'], ['vn-hanoi', 'Hanoi', '河内', 21.028, 105.854]]),
  c('PH', 'Philippines', '菲律宾', 'Southeast Asia', [['ph-manila', 'Manila', '马尼拉', 14.599, 120.984, 'Metro Manila'], ['ph-cebu', 'Cebu', '宿务', 10.316, 123.885]]),
  c('CN', 'China', '中国', 'East Asia & Oceania', [
    ['cn-beijing', 'Beijing', '北京', 39.904, 116.407], ['cn-shanghai', 'Shanghai', '上海', 31.230, 121.474], ['cn-guangzhou', 'Guangzhou', '广州', 23.129, 113.264],
    ['cn-shenzhen', 'Shenzhen', '深圳', 22.543, 114.058], ['cn-chengdu', 'Chengdu', '成都', 30.573, 104.066], ['cn-hangzhou', 'Hangzhou', '杭州', 30.274, 120.155],
  ]),
  c('HK', 'Hong Kong & Macau', '中国香港与澳门', 'East Asia & Oceania', [['hk-hongkong', 'Hong Kong', '香港', 22.319, 114.169, 'HK'], ['mo-macau', 'Macau', '澳门', 22.199, 113.544, 'Macao']]),
  c('TW', 'Taiwan', '中国台湾', 'East Asia & Oceania', [
    ['tw-taipei', 'Taipei', '台北', 25.033, 121.565], ['tw-newtaipei', 'New Taipei', '新北', 25.012, 121.465], ['tw-taichung', 'Taichung', '台中', 24.148, 120.674], ['tw-kaohsiung', 'Kaohsiung', '高雄', 22.627, 120.301],
  ]),
  c('JP', 'Japan', '日本', 'East Asia & Oceania', [['jp-tokyo', 'Tokyo', '东京', 35.676, 139.650], ['jp-osaka', 'Osaka', '大阪', 34.694, 135.502]]),
  c('KR', 'South Korea', '韩国', 'East Asia & Oceania', [['kr-seoul', 'Seoul', '首尔', 37.567, 126.978]]),
  c('AU', 'Australia', '澳大利亚', 'East Asia & Oceania', [['au-sydney', 'Sydney', '悉尼', -33.869, 151.209], ['au-melbourne', 'Melbourne', '墨尔本', -37.814, 144.963], ['au-brisbane', 'Brisbane', '布里斯班', -27.470, 153.026]]),
  c('NZ', 'New Zealand', '新西兰', 'East Asia & Oceania', [['nz-auckland', 'Auckland', '奥克兰', -36.848, 174.763]]),
  c('GB', 'United Kingdom', '英国', 'Americas & Europe', [['gb-london', 'London', '伦敦', 51.507, -0.128], ['gb-manchester', 'Manchester', '曼彻斯特', 53.481, -2.243]]),
  c('US', 'United States', '美国', 'Americas & Europe', [
    ['us-sfbay', 'SF Bay Area', '旧金山湾区', 37.775, -122.419, 'San Francisco|Bay Area|San Jose'], ['us-la', 'Los Angeles', '洛杉矶', 34.052, -118.244, 'LA'],
    ['us-newyork', 'New York', '纽约', 40.713, -74.006, 'NYC'], ['us-seattle', 'Seattle', '西雅图', 47.606, -122.332],
  ]),
  c('CA', 'Canada', '加拿大', 'Americas & Europe', [['ca-vancouver', 'Vancouver', '温哥华', 49.283, -123.121], ['ca-toronto', 'Toronto', '多伦多', 43.653, -79.383]]),
];

export const geoAreas: GeoArea[] = ['Southeast Asia', 'East Asia & Oceania', 'Americas & Europe'];
export const geoAreaZh: Record<GeoArea, string> = { 'Southeast Asia': '东南亚', 'East Asia & Oceania': '东亚与大洋洲', 'Americas & Europe': '欧美' };
export const geoCities: GeoCity[] = geoCountries.flatMap(x => x.cities);
export const popularHubs = ['my-kl', 'my-selangor', 'sg-central', 'hk-hongkong', 'tw-taipei', 'au-sydney'];

/** Existing content stores plain region names; map them (and city names) onto the dictionary. */
const legacy: Record<string, string> = { 'Kuala Lumpur': 'my-kl', Selangor: 'my-selangor', Penang: 'my-penang', Johor: 'my-johor' };

export function findCity(idOrName: string | null | undefined): GeoCity | undefined {
  if (!idOrName) return undefined;
  const key = legacy[idOrName] ?? idOrName;
  const lower = key.toLowerCase();
  return geoCities.find(x => x.id === key || x.name.toLowerCase() === lower || x.zh === key);
}
export const findCountry = (code: string) => geoCountries.find(x => x.code === code);

/** Location filter value: '' (anywhere), 'country:XX', or a city id. Unknown free-text locations match only exactly. */
export function matchesLocation(region: string | null | undefined, selected: string): boolean {
  if (!selected) return true;
  if (!region) return false;
  const city = findCity(region);
  if (selected.startsWith('country:')) return city?.country === selected.slice(8);
  // A chosen place may be a city id or a plain name such as 'Selangor'; both mean the same city.
  const wanted = findCity(selected)?.id ?? selected;
  return city ? city.id === wanted : region.trim().toLowerCase() === selected.trim().toLowerCase();
}

export function locationLabel(selected: string, zh = false): string {
  if (!selected) return zh ? '全球所有地区' : 'Anywhere';
  if (selected.startsWith('country:')) { const k = findCountry(selected.slice(8)); return k ? (zh ? k.zh : k.name) : selected; }
  const city = findCity(selected);
  if (!city) return selected;
  const k = findCountry(city.country);
  return zh ? `${city.zh} · ${k?.zh ?? ''}` : `${city.name}, ${k?.name ?? ''}`;
}

/** Search by English/Chinese city or country name and aliases (e.g. "PJ", "Sing", "雪兰莪"). */
export function searchGeo(query: string): GeoCity[] {
  const q = query.trim().toLowerCase();
  if (!q) return geoCities;
  return geoCities.filter(city => {
    const k = findCountry(city.country);
    return [city.name, city.zh, ...city.aliases, k?.name ?? '', k?.zh ?? '', city.country].some(s => s.toLowerCase().includes(q));
  });
}

export type MapPin = { key: string; lat: number; lng: number; title: string; subtitle: string; kind: 'place' | 'event'; merchantId?: string };
/** Places items on their city's coordinates, spreading items in the same city so pins stay clickable. Unknown places are skipped. */
export function toMapPins(items: { id: string; region: string; title: string; subtitle: string; kind: 'place' | 'event'; merchantId?: string }[]): MapPin[] {
  const seen = new Map<string, number>();
  return items.flatMap(it => {
    const c = findCity(it.region); if (!c) return [];
    const n = seen.get(c.id) ?? 0; seen.set(c.id, n + 1);
    const a = n * 2.4, r = n ? 0.012 * Math.sqrt(n) : 0;
    return [{ key: it.id, lat: c.lat + r * Math.sin(a), lng: c.lng + r * Math.cos(a), title: it.title, subtitle: it.subtitle, kind: it.kind, ...(it.merchantId ? { merchantId: it.merchantId } : {}) }];
  });
}
/** Map view for a location filter value: city → zoom 11, country → its first city at zoom 6, otherwise a regional view. */
export function mapView(selected: string): { center: [number, number]; zoom: number } {
  const c = findCity(selected); if (c) return { center: [c.lat, c.lng], zoom: 11 };
  if (selected.startsWith('country:')) { const k = findCountry(selected.slice(8)); const f = k?.cities[0]; if (f) return { center: [f.lat, f.lng], zoom: 6 }; }
  return { center: [3.14, 101.69], zoom: 5 };
}

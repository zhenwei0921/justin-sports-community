import { useRef, useState } from 'react';
import { Check, ChevronsUpDown, Globe2, MapPin } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { geoAreas, geoAreaZh, geoCountries, findCity, locationLabel, popularHubs, searchGeo } from '@/lib/geo';
import { cn } from '@/lib/utils';

/** Searchable worldwide location picker. Value: '' | 'country:XX' | city id; free text is allowed for unlisted places. Set citiesOnly for publish forms that need one concrete place. */
export function LocationPicker({ value, onChange, zh = false, allowAnywhere = true, citiesOnly = false, label }: { value: string; onChange: (v: string) => void; zh?: boolean; allowAnywhere?: boolean; citiesOnly?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const matches = new Set(searchGeo(query).map(x => x.id));
  const pick = (v: string) => { onChange(v); setOpen(false); setQuery(''); };
  const Item = ({ v, text, sub, letter }: { v: string; text: string; sub?: string; letter?: string }) => (
    <CommandItem value={v} data-letter={letter} onSelect={() => pick(v)}>
      <Check className={cn('size-4', value === v ? 'opacity-100' : 'opacity-0')} />
      <span className="truncate">{text}</span>{sub && <span className="ml-auto text-xs text-muted-foreground truncate">{sub}</span>}
    </CommandItem>
  );
  const typed = query.trim();
  const list = useRef<HTMLDivElement>(null);
  const letters = [...new Set(geoCountries.flatMap(k => [k.name, ...k.cities.map(x => x.name)]).map(n => n.charAt(0).toUpperCase()).filter(c => /[A-Z]/.test(c)))].sort();
  // A–Z rail: tap or drag along it to jump to the first country / city starting with that letter.
  const jump = (letter: string) => { const box = list.current; const target = box?.querySelector<HTMLElement>(`[data-letter="${letter}"]`); if (box && target) box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top; };
  const drag = (e: React.PointerEvent<HTMLDivElement>) => { if (e.type === 'pointermove' && e.buttons === 0) return; const r = e.currentTarget.getBoundingClientRect(); const i = Math.min(letters.length - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * letters.length))); const l = letters[i]; if (l) jump(l); };
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" role="combobox" aria-expanded={open} aria-label={label ?? (zh ? '地区' : 'Location')} className="location-trigger">
        {value ? <MapPin className="size-4 shrink-0" /> : <Globe2 className="size-4 shrink-0" />}
        <span className="truncate">{locationLabel(value, zh)}</span><ChevronsUpDown className="ml-auto size-4 shrink-0 opacity-60" />
      </button>
    </PopoverTrigger>
    <PopoverContent className="w-[min(22rem,calc(100vw-2rem))] p-0" align="start" onWheel={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()}>
      <Command shouldFilter={false}>
        <CommandInput placeholder={zh ? '搜索国家或城市，如 PJ、Sing、悉尼' : 'Search country or city, e.g. PJ, Sing, Sydney'} value={query} onValueChange={setQuery} />
        <div className="location-index-wrap">
        <CommandList ref={list} className="max-h-[min(20rem,45dvh)] overflow-y-auto overscroll-contain touch-pan-y">
                    {typed && !findCity(typed) && matches.size === 0 && <CommandGroup heading={zh ? '自定义地点' : 'Custom location'}><Item v={typed} text={zh ? `使用「${typed}」` : `Use “${typed}”`} /></CommandGroup>}
          {!typed && <CommandGroup heading={zh ? '热门枢纽' : 'Popular hubs'}>
            {allowAnywhere && <Item v="" text={zh ? '全球所有地区' : 'Anywhere'} />}
            {popularHubs.map(id => <Item key={id} v={id} text={locationLabel(id, zh)} />)}
          </CommandGroup>}
          {geoAreas.map(area => {
            const countries = geoCountries.filter(k => k.area === area && k.cities.some(x => matches.has(x.id)));
            if (!countries.length) return null;
            return <CommandGroup key={area} heading={zh ? geoAreaZh[area] : area}>
              {countries.map(k => [
                ...(citiesOnly ? [] : [<Item key={k.code} v={`country:${k.code}`} letter={k.name.charAt(0).toUpperCase()} text={zh ? `${k.zh}（全部）` : `All of ${k.name}`} />]),
                ...k.cities.filter(x => matches.has(x.id)).map(x => <Item key={x.id} v={x.id} letter={x.name.charAt(0).toUpperCase()} text={citiesOnly ? (zh ? x.zh : x.name) : `   ${zh ? x.zh : x.name}`} sub={zh ? x.name : x.zh} />),
              ])}
            </CommandGroup>;
          })}
        </CommandList>
        {!typed && <div className="location-index" role="navigation" aria-label={zh ? '首字母索引' : 'Alphabet index'} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag}>{letters.map(l => <span key={l}>{l}</span>)}</div>}
        </div>
      </Command>
    </PopoverContent>
  </Popover>;
}

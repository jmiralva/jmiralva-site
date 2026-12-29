import { getCollection } from 'astro:content';

export type Kind = 'music' | 'festival' | 'comedy' | 'theater' | 'talk';
export interface Link { id: string; name: string; href: string }
export interface Show {
  id: string; date: string; year: number; month: number; day: number;
  kind: Kind; title?: string; festival?: Link;
  headliners: Link[]; openers: Link[]; lineup: Link[];
  venues: Link[]; city: string;
}

export const KINDS: Record<Kind, string> = {
  music: 'Music', festival: 'Festivals', comedy: 'Comedy', theater: 'Theater', talk: 'Talks',
};
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const cityName = (city: string) => city.split(',')[0];
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* Every show, newest first. Stops the build if a show names a file that doesn't exist. */
export async function getShows(): Promise<Show[]> {
  const [shows, artists, venues, festivals] = await Promise.all([
    getCollection('shows'), getCollection('artists'), getCollection('venues'), getCollection('festivals'),
  ]);
  const index = (list: { id: string; data: { name: string } }[], path: string) =>
    new Map(list.map((e) => [e.id, { id: e.id, name: e.data.name, href: `/${path}/${e.id}/` }]));
  const maps = { artist: index(artists, 'artist'), venue: index(venues, 'venue'), festival: index(festivals, 'festival') };
  const cities = new Map(venues.map((v) => [v.id, v.data.city]));

  return shows.map(({ id, data }) => {
    const find = (type: keyof typeof maps, ref: { id: string }) => {
      const hit = maps[type].get(ref.id);
      if (!hit) throw new Error(`Show "${id}" names the ${type} "${ref.id}", but there is no file for it.`);
      return hit;
    };
    // Exactly one: the CMS form only shows one of them, so saving there would drop the others
    if ([data.event, data.festival, data.headliners.length].filter(Boolean).length !== 1) throw new Error(`Show "${id}" needs one of these, and only one: headliners, an event or a festival.`);
    const date = data.date.toISOString().slice(0, 10);
    const [year, month, day] = date.split('-').map(Number);
    return {
      id, date, year, month, day, kind: data.kind, title: data.event,
      festival: data.festival && find('festival', data.festival),
      headliners: data.headliners.map((r) => find('artist', r)),
      openers: data.openers.map((r) => find('artist', r)),
      lineup: data.lineup.map((r) => find('artist', r)),
      venues: data.venues.map((r) => find('venue', r)),
      city: cities.get(data.venues[0].id)!,
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export const span = (shows: Show[]) => {
  const years = shows.map((s) => s.year), first = Math.min(...years), last = Math.max(...years);
  return first === last ? `${first}` : `${first} to ${last}`;
};

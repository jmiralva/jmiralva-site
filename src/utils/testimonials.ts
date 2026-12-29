// Testimonials live in src/content/testimonials/, one file each. Which one leads
// /testimonials and which ones the home page shows is in src/content/pages/testimonials.yaml.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Testimonial = Omit<CollectionEntry<'testimonials'>['data'], 'order'>;

export async function getTestimonials() {
  const entries = await getCollection('testimonials');
  entries.sort((a, b) =>
    (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || a.id.localeCompare(b.id));

  const picks = await getEntry('testimonialPicks', 'testimonials');
  if (!picks) throw new Error('Missing src/content/pages/testimonials.yaml');

  // Fails the build with a clear message if a picked testimonial was deleted or renamed
  const find = (id: string) => {
    const match = entries.find((entry) => entry.id === id);
    if (!match) throw new Error(`src/content/pages/testimonials.yaml picks "${id}", but there is no such testimonial`);
    return match;
  };

  const lead = find(picks.data.lead.id);
  return {
    lead: lead.data,
    others: entries.filter((entry) => entry !== lead).map((entry) => entry.data),
    home: picks.data.home.map(({ id }) => find(id).data),
  };
}

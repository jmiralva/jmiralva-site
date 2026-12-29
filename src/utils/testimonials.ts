// Testimonials live in src/content/testimonials/, one file each. Which one leads
// /testimonials is in src/content/pages/testimonials.yaml. The home page shows the first
// three with `showOnHome: true`.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Testimonial = Omit<CollectionEntry<'testimonials'>['data'], 'order' | 'showOnHome'>;

export async function getTestimonials() {
  const entries = await getCollection('testimonials');
  entries.sort((a, b) =>
    (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || a.id.localeCompare(b.id));

  const picks = await getEntry('testimonialPicks', 'testimonials');
  if (!picks) throw new Error('Missing src/content/pages/testimonials.yaml');

  // Fails the build with a clear message if the lead testimonial was deleted or renamed
  const lead = entries.find((entry) => entry.id === picks.data.lead.id);
  if (!lead) throw new Error(`src/content/pages/testimonials.yaml picks "${picks.data.lead.id}", but there is no such testimonial`);

  return {
    lead: lead.data,
    others: entries.filter((entry) => entry !== lead).map((entry) => entry.data),
    home: entries.filter((entry) => entry.data.showOnHome).slice(0, 3).map((entry) => entry.data),
  };
}

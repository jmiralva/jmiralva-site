// Testimonials live in src/content/testimonials/, one file each. Which one leads
// /testimonials is in src/content/pages/testimonials.yaml. The home page shows the first
// three with `showOnHome: true`.
import { getCollection, type CollectionEntry } from 'astro:content';
import { getTestimonialsPage } from './pages';

export type Testimonial = Omit<CollectionEntry<'testimonials'>['data'], 'order' | 'showOnHome'>;

export async function getTestimonials() {
  const entries = await getCollection('testimonials');
  entries.sort((a, b) =>
    (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || a.id.localeCompare(b.id));

  const page = await getTestimonialsPage();

  // Fails the build with a clear message if the lead testimonial was deleted or renamed
  const lead = entries.find((entry) => entry.id === page.lead.id);
  if (!lead) throw new Error(`src/content/pages/testimonials.yaml picks "${page.lead.id}", but there is no such testimonial`);

  return {
    lead: lead.data,
    others: entries.filter((entry) => entry !== lead).map((entry) => entry.data),
    home: entries.filter((entry) => entry.data.showOnHome).slice(0, 3).map((entry) => entry.data),
  };
}

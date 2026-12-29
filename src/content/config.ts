// What each kind of content file must contain. A build fails with a clear message
// if a file is missing something required, and the last good version stays live.
// The CMS form for the same files is public/admin/config.yml: change both together.
import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/testimonials' }),
  schema: z.object({
    name: z.string(),
    /** LinkedIn profile; the name shows as plain text if this is missing */
    nameUrl: z.string().url().optional(),
    /**
     * Their title and company from when they worked with Jorge, not today's.
     * If it changed while they overlapped, use the most senior one they held.
     */
    role: z.string(),
    /** Their current title and company, if they've moved on since (shown as "Now …") */
    now: z.string().optional(),
    quote: z.string(),
    /** Shorter excerpt for the home page. Show a cut mid-sentence with "…" */
    snippet: z.string().optional(),
    /** Puts it on the home page, which has room for three (the first three by order) */
    showOnHome: z.boolean().default(false),
    /** Position on /testimonials, set by dragging in the CMS. New ones go last. */
    order: z.number().optional(),
  }).strict(),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /** One plain-text sentence for the home page */
    summary: z.string(),
    /** Markdown, for /projects */
    description: z.string(),
    url: z.string().url(),
    image: image(),
    altText: z.string(),
    /** Markdown, for /projects */
    techStack: z.string(),
    /** False keeps a project off the home page crate (it stays on /projects) */
    showOnHome: z.boolean().default(true),
    order: z.number().optional(),
  }).strict(),
});

/** Choices for the testimonials page */
const testimonialPicks = defineCollection({
  loader: glob({ pattern: 'testimonials.yaml', base: './src/content/pages' }),
  schema: z.object({
    lead: reference('testimonials'),
  }).strict(),
});

export const collections = { blog, testimonials, projects, testimonialPicks };

import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { socialIconNames } from '../../src/data/social-icons';

const files = (folder: string) => glob({ pattern: '*.yaml', base: `./src/content/${folder}` });

/* One file per show. Names point to files in artists/, venues/ and festivals/. */
const shows = defineCollection({
  loader: files('shows'),
  schema: z.object({
    date: z.date(),
    kind: z.enum(['music', 'festival', 'comedy', 'theater', 'talk']),
    event: z.string().optional(), // the name of a play or event with no headliner. Not called `title`: the CMS fills in a blank `title` by itself
    festival: reference('festivals').optional(),
    headliners: z.array(reference('artists')).default([]),
    openers: z.array(reference('artists')).default([]),
    lineup: z.array(reference('artists')).default([]), // festivals: every act seen
    venues: z.array(reference('venues')).min(1),
  }).strict(),
});

const artists = defineCollection({
  loader: files('artists'),
  schema: z.object({
    name: z.string(),
    music: z.boolean().default(true), // false hides the music links (comedians, writers)
    spotify: z.url().optional(),
    appleMusic: z.url().optional(),
  }).strict(),
});

const venues = defineCollection({
  loader: files('venues'),
  schema: z.object({
    name: z.string(),
    city: z.string(),
    address: z.string().optional(),
    closed: z.boolean().default(false),
    nameNow: z.string().optional(), // if it has been renamed since
  }).strict(),
});

const festivals = defineCollection({
  loader: files('festivals'),
  schema: z.object({ name: z.string(), website: z.url().optional() }).strict(),
});

/* The footer's text and links: jmiralva.me's own settings file, so both sites always match */
const siteSettings = defineCollection({
  loader: glob({ pattern: 'site.yaml', base: '../src/content/settings' }),
  schema: z.object({
    footerHeading: z.string(),
    footerTagline: z.string(),
    socialLinks: z.array(z.object({ label: z.string(), url: z.url(), icon: z.enum(socialIconNames) })),
  }),
});

export const collections = { shows, artists, venues, festivals, siteSettings };

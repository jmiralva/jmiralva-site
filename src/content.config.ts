// What each kind of content file must contain. A build fails with a clear message
// if a file is missing something required, and the last good version stays live.
// The CMS form for the same files is public/admin/config.yml: change both together.
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { socialIconNames } from './data/social-icons';

const blog = defineCollection({
  // Files starting with _ are skipped
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    /** Shows under the title on the blog page, and in search results */
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    /** Picture for link previews, e.g. /images/photo.webp */
    heroImage: z.string().optional(),
    /**
     * Drafts only show when running the site locally. Required, because the CMS
     * treats a post without it as a draft and would unpublish it on the next save.
     */
    draft: z.boolean(),
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/testimonials' }),
  schema: z.object({
    name: z.string(),
    /** LinkedIn profile; the name shows as plain text if this is missing */
    nameUrl: z.url().optional(),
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
    url: z.url(),
    image: image(),
    altText: z.string(),
    /** Markdown, for /projects */
    techStack: z.string(),
    /** False keeps a project off the home page crate (it stays on /projects) */
    showOnHome: z.boolean().default(true),
    /** Position on /projects and in the crate, set by dragging in the CMS. New ones go last. */
    order: z.number().optional(),
  }).strict(),
});

// ---- One file per page, plus site-wide settings ----

/** A collection holding a single file, e.g. src/content/pages/home.yaml */
const singleFile = <T extends z.ZodRawShape>(folder: string, name: string, shape: T) =>
  defineCollection({
    loader: glob({ pattern: `${name}.yaml`, base: `./src/content/${folder}` }),
    schema: z.object(shape).strict(),
  });

/** Browser tab title, and the summary shown in search results and link previews */
const seo = z.object({ title: z.string(), description: z.string() }).strict();
const section = z.object({ heading: z.string(), intro: z.string() }).strict();
const pageHeader = { title: z.string(), intro: z.string(), seo };

const homePage = singleFile('pages', 'home', {
  opening: z.string(),
  intro: z.string(),
  aside: z.string(),
  /** Markdown */
  credits: z.string(),
  projects: section,
  testimonials: section,
  writing: section,
  seo,
});

const aboutPage = singleFile('pages', 'about', {
  ...pageHeader,
  /** Markdown */
  body: z.string(),
  asideHeading: z.string(),
  asideList: z.array(z.string()).min(1),
});

const projectsPage = singleFile('pages', 'projects', pageHeader);
const blogPage = singleFile('pages', 'blog', pageHeader);

const testimonialsPage = singleFile('pages', 'testimonials', {
  ...pageHeader,
  /** The big opening quote */
  lead: reference('testimonials'),
});

const siteSettings = singleFile('settings', 'site', {
  footerHeading: z.string(),
  footerTagline: z.string(),
  socialLinks: z.array(z.object({
    label: z.string(),
    url: z.url(),
    icon: z.enum(socialIconNames),
  }).strict()),
});

export const collections = {
  blog, testimonials, projects,
  homePage, aboutPage, projectsPage, testimonialsPage, blogPage, siteSettings,
};

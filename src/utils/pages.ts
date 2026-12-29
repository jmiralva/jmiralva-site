// Text for each page (src/content/pages/) and for the whole site (src/content/settings/site.yaml)
import { getEntry } from 'astro:content';

const missing = (file: string) => new Error(`Missing or empty src/content/${file}.yaml`);

export async function getHomePage() {
  const entry = await getEntry('homePage', 'home');
  if (!entry) throw missing('pages/home');
  return entry.data;
}

export async function getAboutPage() {
  const entry = await getEntry('aboutPage', 'about');
  if (!entry) throw missing('pages/about');
  return entry.data;
}

export async function getProjectsPage() {
  const entry = await getEntry('projectsPage', 'projects');
  if (!entry) throw missing('pages/projects');
  return entry.data;
}

export async function getTestimonialsPage() {
  const entry = await getEntry('testimonialsPage', 'testimonials');
  if (!entry) throw missing('pages/testimonials');
  return entry.data;
}

export async function getBlogPage() {
  const entry = await getEntry('blogPage', 'blog');
  if (!entry) throw missing('pages/blog');
  return entry.data;
}

export async function getSiteSettings() {
  const entry = await getEntry('siteSettings', 'site');
  if (!entry) throw missing('settings/site');
  return entry.data;
}

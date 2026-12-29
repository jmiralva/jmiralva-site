import { getCollection } from 'astro:content';
import { projects as unmoved, type Project } from '../data/projects';

/** All projects in display order: the ones in src/content/projects/ plus those still in src/data/projects.ts */
export async function getProjects(): Promise<Project[]> {
  const moved = (await getCollection('projects')).map((entry) => entry.data);
  return [...moved, ...unmoved].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
}

/** Projects for the home page crate */
export async function getHomeProjects() {
  return (await getProjects()).filter((project) => project.showOnHome !== false);
}

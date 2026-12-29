// Projects live in src/content/projects/, one file each.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>['data'];

/** All projects in display order. New ones without a position go last. */
export async function getProjects(): Promise<Project[]> {
  const projects = (await getCollection('projects')).map((entry) => entry.data);
  return projects.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title));
}

/** Projects for the home page crate */
export async function getHomeProjects() {
  return (await getProjects()).filter((project) => project.showOnHome);
}

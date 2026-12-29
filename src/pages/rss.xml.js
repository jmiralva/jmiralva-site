import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { getBlogPage } from '../utils/pages';

export async function GET(context) {
  const posts = await getCollection('blog');
  const page = await getBlogPage();

  // Sort posts by date (newest first)
  const sortedPosts = posts.sort((a, b) =>
    new Date(b.data.pubDate) - new Date(a.data.pubDate)
  );

  return rss({
    title: 'Jorge Mir Alvarez | Blog',
    description: page.intro.replace(/\.$/, ''),
    site: context.site,
    items: sortedPosts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/blog/${post.slug}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}

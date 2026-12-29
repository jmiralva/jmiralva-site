import rss from '@astrojs/rss';
import { getBlogPage } from '../utils/pages';
import { getSortedPosts } from '../utils/posts';

export async function GET(context) {
  const posts = await getSortedPosts();
  const page = await getBlogPage();

  return rss({
    title: 'Jorge Mir Alvarez | Blog',
    description: page.intro.replace(/\.$/, ''),
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/blog/${post.slug}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}

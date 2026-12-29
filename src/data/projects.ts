// Side projects. Being moved to src/content/projects/ (one file each, editable in the
// CMS); Snappier is there already. `getProjects` in src/utils/projects.ts joins the two.
// The home page flips through them using `summary`;
// /projects shows the full `description` and `techStack` (both may contain HTML links).
// Every project is on both pages unless it sets `showOnHome: false` (then /projects only).
import type { ImageMetadata } from 'astro';
import crwGuideImg from '../assets/projects/chicago-restaurant-week-guide-share-card.png';
import socialcalImg from '../assets/projects/socialcal-share-card.png';
import wanderlustImg from '../assets/projects/wanderlust-travel-app.png';
import platesImg from '../assets/projects/plates-with-p-chicago-restaurant-week-guide.png';
import notionImg from '../assets/projects/notion-job-search-workspace.png';

export interface Project {
  title: string;
  /** One plain-text sentence for the home page */
  summary: string;
  description: string;
  url: string;
  image: ImageMetadata;
  altText: string;
  techStack: string;
  /** Set to false to keep a project off the home page crate (it stays on /projects) */
  showOnHome?: boolean;
  /** Position in the list, lowest first */
  order?: number;
}

export const projects: Project[] = [
  {
    title: 'Chicago Restaurant Week Guide',
    order: 1,
    summary: 'Every Chicago Restaurant Week menu, rated against the regular menu so you can find the deals worth booking.',
    description: 'An independent guide to Chicago Restaurant Week 2027. It prices every prix fixe menu at 500+ restaurants against the restaurant\'s regular menu and rates the deal. Search, filters, a map and shortlists you can share with friends help you narrow it down to the handful you\'re most excited about.',
    url: 'https://chicagorestaurantweek.guide/',
    image: crwGuideImg,
    altText: 'Chicago Restaurant Week .guide logo on a light blue background beside a ticket that reads "Find your deal" with a three-star Great deal label',
    techStack: 'Built with Claude Code as an Astro and Svelte site on a Cloudflare Worker, with a D1 database for shortlists and MapLibre for the map. A daily GitHub Actions pipeline uses Claude to read every restaurant\'s menus and match each course to the regular menu. It also has a public MCP server, so AI assistants can look up deals.'
  },
  {
    title: 'SocialCal',
    order: 3,
    summary: 'Find the best days to meet up with friends.',
    description: 'Find the best days to meet up with friends. Create a calendar, share the link, and see which dates work for the most people. Free, with no sign-up or accounts.',
    url: 'https://socialcal.rsvp/',
    image: socialcalImg,
    altText: "SocialCal logo and the tagline \"Turn 'we should hang out' into an actual date\" beside a month calendar with friends' available days tallied and the 18th circled",
    techStack: 'Built with Claude Code on Cloudflare Pages with Pages Functions and a D1 database for the API.'
  },
  {
    title: 'Wanderlust',
    order: 4,
    summary: 'An AI travel planner that helps you find the perfect destination for your next trip and discover things to do there.',
    description: 'An AI travel planner that helps you find the perfect destination for your next trip and discover things to do there.',
    url: 'https://wanderlust-guide.netlify.app/',
    image: wanderlustImg,
    altText: 'Wanderlust travel app showing personalized destination recommendations with AI-powered suggestions',
    techStack: 'Built using Lovable and Supabase. Integrates with OpenAI for travel recommendations and content, Unsplash for location images, and Google Maps for the origin autocomplete.'
  },
  {
    title: 'Plates With P\'s Chicago Restaurant Week 2026 Guide',
    order: 5,
    summary: 'A collaboration with Chicago influencer Paige Serena to identify the best deals for Chicago Restaurant Week 2026.',
    description: 'A collaboration with Chicago influencer <a href="https://www.instagram.com/paigeserena/" target="_blank" rel="noopener noreferrer">Paige Serena</a> to identify the best deals for Chicago Restaurant Week 2026. Featured on Block Club Chicago\'s <a href="https://blockclubchicago.org/2026/01/20/looking-for-chicago-restaurant-week-2026-deals-these-chicagoans-found-them/" target="_blank" rel="noopener noreferrer">Restaurant Week story</a>.',
    url: 'https://pwp-chicago-restaurant-week.netlify.app/',
    image: platesImg,
    altText: 'Chicago Restaurant Week 2026 guide showing a curated list of restaurant deals with pricing and menu details',
    techStack: 'Paige built a spreadsheet breaking down the restaurants, and I used Claude Opus to turn it into a website.',
    showOnHome: false
  },
  {
    title: 'Job Tracking Workspace',
    order: 6,
    summary: 'A complete job tracking workspace for candidates applying to jobs.',
    description: 'A complete job tracking workspace for candidates applying to jobs. Candidates can track job applications, interviews, updates to their processes, from a centralized space. The project is available as pay-what-you-want on Gumroad.',
    url: 'https://jmiralva.gumroad.com/l/notion-job-search-workspace',
    image: notionImg,
    altText: 'Notion job search workspace dashboard displaying application tracking, interview status, and job listing database',
    techStack: 'Built entirely in Notion, and uses the <a href="https://savetonotion.so/" target="_blank" rel="noopener noreferrer">Save to Notion</a> Chrome extension to save job listings to a database.',
    showOnHome: false
  }
];

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Quick Reference

**Common Tasks** (in this file):
- [Writing blog posts](#writing-blog-posts)
- [Adding a project](#adding-a-new-project)
- [Adding a testimonial](#adding-a-new-testimonial)
- [Adding a show](#adding-a-show)
- [Updating navigation](#updating-navigation)
- [Adding optimized images](#adding-optimized-images)
- [Local development](#local-development)

**Architecture Details** (separate file):
- [Design system](context/ARCHITECTURE.md#design-system)
- [Component patterns](context/ARCHITECTURE.md#reusable-components)
- [Blog system architecture](context/ARCHITECTURE.md#blog-system)
- [Responsive design](context/ARCHITECTURE.md#responsive-design)
- [JavaScript organization](context/ARCHITECTURE.md#javascript-organization)

---

## Project Overview

This is a personal portfolio website for Jorge Mir Alvarez, a product manager based in Chicago. The site is deployed on Netlify and includes pages for home, about, projects, testimonials, and a blog.

## Tech Stack

- **Framework**: Astro 7 (static site generator)
- **Content**: Markdown for blog posts, Astro components for pages
- **Styling**: Custom CSS with CSS variables, responsive design using media queries. Riso two-ink print look (see [Design system](context/ARCHITECTURE.md#design-system))
- **Fonts**: Google Fonts (Bricolage Grotesque for display, Newsreader for body text)
- **Icons**: Font Awesome Free icons embedded as inline SVGs in `src/data/social-icons.ts` (no icon font loaded)
- **Deployment**: Netlify (configured via `netlify.toml`)
- **Build**: Node.js (npm) with Astro CLI. `.nvmrc` sets the Node version Netlify builds with; Astro 7 needs 22.23.4 or later. The shows site has its own (`shows/.nvmrc`)

## Site Structure

```
/
├── src/
│   ├── pages/              # Astro pages (generate routes)
│   │   ├── index.astro     # Home page (hero, project crate, testimonial snippets, recent posts)
│   │   ├── about.astro     # About page
│   │   ├── projects.astro  # Projects page (data-driven)
│   │   ├── testimonials.astro  # Testimonials page (data-driven)
│   │   ├── rss.xml.js      # RSS feed
│   │   └── blog/
│   │       ├── index.astro         # Blog index/listing
│   │       └── [...slug].astro     # Dynamic blog post route
│   ├── components/         # Reusable components
│   │   ├── ProjectCrate.astro      # Home page project "record crate" flipper
│   │   ├── ProjectCard.astro       # Project row on /projects
│   │   ├── TestimonialCard.astro   # Testimonial quote
│   │   └── PostList.astro          # Dated list of blog posts
│   ├── data/
│   │   └── social-icons.ts # Icons for the footer's social links
│   ├── utils/
│   │   ├── posts.ts        # Sorted blog posts and date formatting
│   │   ├── projects.ts     # All projects in order, plus the home page ones
│   │   ├── testimonials.ts # Testimonials in order, plus the lead and home page picks
│   │   ├── pages.ts        # Each page's text, and the site settings
│   │   └── markdown.ts     # Markdown text to HTML
│   ├── layouts/
│   │   ├── BaseLayout.astro    # Shared layout (nav, footer, meta)
│   │   └── BlogPost.astro      # Blog post layout
│   ├── assets/             # Images for optimization (processed by Astro)
│   │   ├── headshot.jpg    # Profile photo
│   │   └── projects/       # Project screenshots
│   ├── content.config.ts   # What each content file must contain
│   └── content/
│       ├── testimonials/       # One YAML file per testimonial
│       ├── projects/           # One YAML file per project
│       ├── pages/              # Each page's text (home, about, projects, testimonials, blog)
│       ├── settings/site.yaml  # Footer text and social links
│       └── blog/               # Markdown blog posts
│           └── *.md
├── shows/                  # shows.jmiralva.me: a separate Astro project (see "Adding a Show")
├── scripts/
│   └── post.mjs            # npm run post: sends a markdown file to the site as a draft
├── public/                 # Static assets (copied to dist/ as-is)
│   ├── admin/              # The CMS at /admin
│   ├── styles.css          # Global stylesheet
│   └── assets/
│       └── favicons/       # Favicon files
├── astro.config.mjs        # Astro configuration
├── tsconfig.json           # TypeScript configuration
├── package.json            # Dependencies and scripts
└── netlify.toml            # Netlify build configuration
```

## Development Workflow

### Local Development
```bash
npm install              # Install dependencies (first time only)
npm run dev              # Start dev server at http://localhost:4321/
npm run build            # Build for production (output to dist/)
npm run preview          # Preview production build locally
```

### Making Changes

**Updating page content:**
- Edit the page's text in `src/content/pages/` (or at jmiralva.me/admin). The `.astro` files in `src/pages/` hold the layout
- Changes are automatically reloaded in dev mode

**Writing blog posts:**
Jorge writes in Obsidian or iA Writer. To send a file to the site as a draft:
```bash
npm run post -- "My post.md"             # a name in Jorge's Posts folder, or a full path
npm run post -- "My post.md" --dry-run   # shows the result, sends nothing
```
- It uses the file's opening `# heading` (or its file name) as the title, copies in images, and pushes only that draft to `main`. Add `--description "One sentence"` when running it for Jorge, with Jorge's wording or approval
- Jorge publishes by turning off Draft at jmiralva.me/admin. Don't publish a post unless Jorge asks
- After that the site's copy is the real one. Changes to the original file don't carry over
- The Posts folder is set per computer with `git config blog.postsFolder "/path"`. It isn't in the repo

To write one directly, add a `.md` file in `src/content/blog/`:
```markdown
---
title: 'Post Title'
description: 'Brief description'   # optional
pubDate: 2025-12-23
draft: false                       # required: true keeps it off the site
heroImage: '/images/photo.webp'    # optional: picture for link previews
---

Your markdown content here...
```
Drafts show when running the site locally, marked "Draft:". They stay off the built site, but anyone can read them in the public GitHub repo.

**Modifying shared layout:**
- Edit `src/layouts/BaseLayout.astro` to change nav, footer, or meta tags
- Changes apply to all pages automatically

**Styling:**
- Edit `public/styles.css` for global styles
- Add component-specific styles using `<style>` tags in `.astro` files

### Deployment
Netlify automatically builds and deploys when pushing to the main branch:
1. Runs `npm run build` (configured in `netlify.toml`)
2. Publishes the `dist/` directory
3. Site is live at https://jmiralva.me

## Common Modifications

### Adding a New Page
1. Create `src/pages/pagename.astro`
2. Import and use `BaseLayout`:
   ```astro
   ---
   import BaseLayout from '../layouts/BaseLayout.astro';
   ---

   <BaseLayout title="Page Title" description="Description" canonicalURL="https://jmiralva.me/pagename/">
     <header class="page-head">
       <div class="wrap">
         <h1 class="page-title">Page Title</h1>
         <p class="page-intro">Optional intro line</p>
       </div>
     </header>
     <div class="wrap page-body">
       <!-- Your content -->
     </div>
   </BaseLayout>
   ```
   Don't add a `<main>` tag: `BaseLayout` already wraps every page in `<main id="main">` (the skip link targets it).
   Write page addresses with a trailing slash (`/pagename/`), in links and in `canonicalURL`: Netlify redirects `/pagename` to `/pagename/`.
3. Add the page to the `navLinks` list in `BaseLayout.astro` if it belongs in the nav

### Updating Navigation
- Edit the `navLinks` list in `src/layouts/BaseLayout.astro`
- Changes automatically apply to all pages
- The shows site has its own copy of the nav in `shows/src/layouts/Base.astro`. Change both together

### Updating Social Links and the Footer
- Edit `src/content/settings/site.yaml`, or use jmiralva.me/admin
- Each link's `icon` is a name from `src/data/social-icons.ts`. A new icon goes there (SVG path from Font Awesome Free) and in the "Icon" choices in `public/admin/config.yml`

### Adding a New Project
Jorge can do this at jmiralva.me/admin. To do it in the files, put the image in `src/assets/projects/` (portrait or landscape both work; images sit in a fixed frame) and add `src/content/projects/project-name.yaml`:
```yaml
title: Project Name
url: https://project-url.com
summary: One plain-text sentence for the home page
description: What it does. Markdown, so [links](https://example.com) work
techStack: How it was built. Also markdown
image: ../../assets/projects/new-project.png
altText: Descriptive alt text for accessibility and SEO
showOnHome: true   # false keeps it on /projects but off the home page
order: 7           # position; lowest first
```
It appears in the home page crate and on /projects. The crate shows up to four sleeves at once; any extras wait at the back until someone flips to them.

### Adding a New Testimonial
Jorge can do this at jmiralva.me/admin. To do it in the files, add `src/content/testimonials/first-last.yaml`:
```yaml
name: Person Name
nameUrl: https://linkedin.com/in/person   # optional
role: Their Title, Company                # from when you worked together
now: Current Title, Company               # optional: only if they've moved on; shows as "Now …"
quote: What they said about you
snippet: Short excerpt for the home page  # optional
showOnHome: true                          # optional: the home page shows the first three with this
order: 12                                 # position on /testimonials
```
It appears on /testimonials automatically. The big opening quote is picked in `src/content/pages/testimonials.yaml`, by file name without `.yaml`. If a snippet starts or ends mid-sentence, show the cut with "…".

### Adding a Show
shows.jmiralva.me lives in `shows/`, with its own `package.json` and Netlify site (`jmiralva-shows`). Jorge adds shows at jmiralva.me/admin, or tells Claude about one; Claude adds it, looks up the links, checks the build, and publishes on Jorge's word. Past shows only.

Add `shows/src/content/shows/YYYY-MM-DD-name.yaml`:
```yaml
date: 2026-03-05
kind: "music"                 # music, festival, comedy, theater or talk
headliners: ["lcd-soundsystem"]
# or, in place of headliners (the build stops unless there is exactly one of the three):
# event: "Hamilton"           # plays and named events. Everyone on the bill goes in openers
# festival: "festival-file"   # festivals
openers: ["automatic"]        # optional
lineup: ["artist-file"]       # festivals: every act seen
venues: ["byline-bank-aragon-ballroom"]
```
- Artists, venues and festivals are file names without `.yaml` from `artists/`, `venues/` and `festivals/` in `shows/src/content/`. Add a file for anyone new; the build fails if a name has no file
- Artist: `name`, `spotify`, `appleMusic`. Check that each link is the right artist. `music: false` hides the links (comedians, writers)
- Venue: `name`, `city`, `address`, plus `closed: true` or `nameNow` if they apply
- Festival: `name`, `website`
- Shows added in the CMS are named by date and kind (`2026-03-05-music.yaml`) and leave music links empty if Jorge doesn't have them. Fill the gaps when asked
- Check with `cd shows && npm run build`. To see it, run `npm run dev -- --port 4322` in `shows/`
- Never add who Jorge went with, seats, prices or order details: the repo is public

### The CMS
- `/admin` is Sveltia CMS: `public/admin/index.html` loads it and `public/admin/config.yml` defines the forms. Each save is a commit straight to `main`, so **run `git fetch` before editing content**
- The forms and the checks in `src/content.config.ts` (`shows/src/content.config.ts` for shows) describe the same files. Change both together
- Don't name a content field `title` if it can be empty: the CMS lists fill it in with the file name
- The CMS version is pinned with an integrity hash in `index.html`. Update both at once
- It covers blog posts, testimonials, projects, page text, the footer and social links, plus the shows site's shows, artists, venues and festivals. Artists can't be deleted there, since a show could lose its only name. Menus and page layout are only in the files

### Adding Optimized Images
1. Place images in `src/assets/` (NOT `public/`)
2. Import the image:
   ```javascript
   import myImage from '../assets/my-image.jpg';
   ```
3. Use Astro's `Image` component:
   ```astro
   import { Image } from 'astro:assets';
   <Image src={myImage} alt="Description" width={800} height={600} />
   ```
4. Astro will automatically optimize, resize, and convert to WebP

## Core Architecture Patterns

**Astro Pages and Routing**: File-based routing in `src/pages/` - each `.astro` file becomes a route. Dynamic routes use `[...slug]` pattern.

**Shared Layout Component**: `BaseLayout.astro` provides HTML structure, navigation, footer, meta tags, and SEO enhancements for all pages.

**Reusable Components**: `ProjectCrate`, `ProjectCard`, `TestimonialCard` and `PostList` accept props, making it easy to add items by adding content files.

**Data-Driven Pages**: Testimonials, projects, page text and social links live in `src/content/`, mapped to components on every page that needs them - no HTML duplication.

**Image Optimization**: Images in `src/assets/` are automatically converted to WebP, resized, lazy loaded, and cache-busted.

📚 **For detailed architecture patterns**, see [ARCHITECTURE.md](context/ARCHITECTURE.md)

## Important Notes

- **Build process required**: This is an Astro site with a build step (not a static HTML site)
- **Component architecture**: Navigation, footer, project cards, and testimonials use reusable components
- **Design rules**: Pink (`--pink`) is decoration only and never used for text. Keep the copy free of record-sleeve puns; the music nod lives in the visuals
- **Image locations matter**: `src/assets/` for optimized images, `public/` for static files
- **Content collections**: Blog posts use Astro's content collections for type safety
- **Spaces between elements**: `compressHTML: true` in `astro.config.mjs` keeps them. Astro 7's default removes them and can run words together
- **Static output**: Site is fully static (no server-side rendering)
- **Dependencies**: Managed via npm; keep `package.json` and `package-lock.json` in sync
- **Git workflow**: Single `main` branch with clean commits
- **Session logging**: At the end of each work session, update `context/SESSION_LOG.md` with work done, decisions made, and any important context for next session

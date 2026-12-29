// Sends a markdown file from this computer to the site as a blog draft.
//
//   npm run post -- "My post.md"
//   npm run post -- "path/to/My post.md" --description "One sentence" --dry-run
//
// Given only a name, it looks in the folder set with:
//   git config blog.postsFolder "/path/to/Posts"
//
// The original file is never changed. The draft is committed from a temporary copy of
// the latest site, so nothing else on this computer goes out with it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import yaml from 'js-yaml';
import sharp from 'sharp';

class Stop extends Error {}
const stop = (message) => { throw new Stop(message); };
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slugify = (text) => plain(text).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const isFile = (p) => existsSync(p) && statSync(p).isFile();

function postsFolder() {
  try { return git(['config', 'blog.postsFolder']); } catch { return ''; }
}

function findPost(name) {
  const typed = name.replace(/^~(?=\/)/, homedir());
  const from = process.env.INIT_CWD || process.cwd();
  const folder = postsFolder();
  const places = [path.resolve(from, typed), ...(folder ? [path.join(folder, typed)] : [])];
  for (const place of places) for (const p of [place, `${place}.md`]) if (isFile(p)) return p;
  stop(`Can't find "${name}".${folder ? ` I also looked in ${folder}` : ' To look posts up by name, set the folder once with: git config blog.postsFolder "/path/to/Posts"'}`);
}

/** Splits off the properties block at the top of the file, if there is one */
function readParts(text) {
  const match = text.match(/^---\n([\s\S]*?)\n?---[ \t]*(?:\n|$)/);
  if (!match) return { props: {}, body: text };
  let props;
  try { props = yaml.load(match[1]) ?? {}; } catch (e) { stop(`The properties at the top of the file can't be read: ${e.reason ?? e.message}`); }
  // A post that opens with a divider line, not a properties block
  if (typeof props !== 'object' || Array.isArray(props)) return { props: {}, body: text };
  return { props, body: text.slice(match[0].length) };
}

function readDate(value) {
  if (!value) {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  }
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) stop(`The date "${value}" can't be read. Write it like 2026-12-28.`);
  return date.toISOString().slice(0, 10);
}

/** Runs a change on the text, leaving code samples alone */
const outsideCode = (text, change) =>
  text.split(/(^(?:```|~~~)[\s\S]*?^(?:```|~~~)[^\n]*$|`[^`\n]+`)/m).map((part, i) => (i % 2 ? part : change(part))).join('');

/** Finds an image next to the post, or anywhere in the same Obsidian vault */
function findImage(name, postFile) {
  let decoded = name;
  try { decoded = decodeURIComponent(name); } catch { /* a name with a plain % in it */ }
  for (const n of [name, decoded]) {
    const beside = path.resolve(path.dirname(postFile), n.replace(/^~(?=\/)/, homedir()));
    if (isFile(beside)) return beside;
    const below = path.join(path.dirname(postFile), n);
    if (isFile(below)) return below;
  }
  let vault = path.dirname(postFile);
  while (!existsSync(path.join(vault, '.obsidian'))) {
    if (vault === path.dirname(vault)) return null;
    vault = path.dirname(vault);
  }
  const inVault = path.join(vault, decoded);
  if (isFile(inVault)) return inVault;
  const wanted = path.basename(decoded).normalize();
  const matches = [];
  const look = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) look(p);
      else if (entry.name.normalize() === wanted) matches.push(p);
    }
  };
  look(vault);
  if (matches.length > 1) stop(`More than one image is called "${wanted}":\n  ${matches.join('\n  ')}\nRename one, or use its full path in the post.`);
  return matches[0] ?? null;
}

const IMAGE = /\.(png|jpe?g|webp|gif|svg|avif|tiff?|heic)$/i;

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { description: { type: 'string' }, 'dry-run': { type: 'boolean' } },
  });
  if (!positionals.length) stop('Which file? For example: npm run post -- "My post.md"');

  const file = findPost(positionals.join(' '));
  if (!/\.(md|markdown|txt)$/i.test(file)) stop(`${path.basename(file)} isn't a markdown file.`);
  const { props, body: rawBody } = readParts(readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  const notes = [];

  // Title: the file's own title, else its opening "# heading", else the file name.
  // The site shows the title above the post, so the heading comes out of the text.
  let body = rawBody.trim();
  const heading = body.match(/^# +(.+?)[ \t#]*(?:\n|$)/);
  const headingText = heading?.[1].replace(/[*_`]/g, '').trim();
  const title = String(props.title || headingText || path.basename(file).replace(/\.\w+$/, '')).trim();
  if (heading && plain(headingText) === plain(title)) body = body.slice(heading[0].length).trim();
  const slug = slugify(title);
  if (!slug) stop('The title needs at least one letter or number, to make the page address.');
  if (!body) stop('The file has no text besides its title.');

  // Obsidian extras that would show up as stray symbols, or were never meant to be public
  body = outsideCode(body, (text) => text.replace(/%%[\s\S]*?%%/g, () => {
    notes.push('Left out an Obsidian comment (%% … %%)');
    return '';
  }));

  // Images: find each one, and point the post at the copy on the site
  const images = new Map();
  const missing = [];
  const addImage = (ref) => {
    const source = findImage(ref, file);
    if (!source) { missing.push(ref); return ref; }
    if (/\.heic$/i.test(source)) stop(`${path.basename(source)} is a HEIC photo, which browsers can't show. Export it as JPEG first.`);
    if (!images.has(source)) {
      const keep = source.match(/\.(gif|svg)$/i)?.[0].toLowerCase();
      const base = `${slug}-${slugify(path.basename(source).replace(/\.\w+$/, '')) || 'image'}`;
      const taken = [...images.values()];
      let name = base;
      for (let n = 2; taken.some((t) => t.startsWith(`${name}.`)); n += 1) name = `${base}-${n}`;
      images.set(source, name + (keep ?? '.webp'));
    }
    return `/images/${images.get(source)}`;
  };
  const isWeb = (ref) => /^(https?:|data:|\/\/)/i.test(ref);
  body = outsideCode(body, (text) => text
    // Obsidian: ![[photo.png]] or ![[photo.png|300]] or ![[photo.png|description]]
    .replace(/!\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g, (_, ref, extra = '') => {
      if (!IMAGE.test(ref.trim())) stop(`The post embeds "${ref.trim()}", which isn't an image. Paste its text in, or take it out.`);
      return `![${/^\d+(x\d+)?$/.test(extra) ? '' : extra}](<${ref.trim()}>)`;
    })
    // iA Writer: a line holding only /photo.png or /photo.png "Description"
    .replace(/^\/(\S[^\n"]*?\.(?:png|jpe?g|webp|gif|svg|heic))(?:[ \t]+"([^"\n]*)")?[ \t]*$/gim, (_, ref, alt = '') => `![${alt}](<${ref}>)`)
    // Standard: ![description](photo.png "title")
    .replace(/!\[([^\]]*)\]\(\s*(?:<([^>\n]+)>|((?:[^\s()]|\([^\s()]*\))+))((?:\s+(?:"[^"\n]*"|'[^'\n]*'))?)\s*\)/g, (whole, alt, a, b, titleText) => {
      const ref = a ?? b;
      if (!alt.trim()) notes.push(`The image ${path.basename(ref)} has no description. Add one in the editor for people using a screen reader`);
      return isWeb(ref) ? whole : `![${alt}](${addImage(ref)}${titleText})`;
    })
    .replace(/(<img\b[^>]*?\bsrc=)(["'])(.*?)\2/gi, (whole, start, q, ref) => (isWeb(ref) ? whole : `${start}${q}${addImage(ref)}${q}`))
    // Links to other notes become plain text
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, note, label) => {
      notes.push(`Turned a link to the note "${note}" into plain text`);
      return label ?? note;
    }));
  if (/!\[[^\]]*\]\[|!\[[^\]]+\](?![([])/.test(body.replace(/`[^`]*`/g, ''))) notes.push('An image is written in a way this command does not handle. Check it in the editor');
  if (missing.length) stop(`Can't find ${missing.length === 1 ? 'an image' : 'some images'} used in the post:\n  ${missing.join('\n  ')}\nNothing was sent.`);
  body = body.replace(/\n{3,}/g, '\n\n').trim();

  const known = ['title', 'description', 'pubDate', 'date', 'draft'];
  const ignored = Object.keys(props).filter((key) => !known.includes(key));
  if (ignored.length) notes.push(`Left out these properties: ${ignored.join(', ')}`);
  const pubDate = readDate(props.pubDate ?? props.date);

  console.log(`\nTitle:    ${title}\nAddress:  jmiralva.me/blog/${slug}/ (once published)\nDate:     ${pubDate}\nImages:   ${images.size || 'none'}`);

  // Check against the latest site before asking for anything
  try { git(['fetch', '--quiet', 'origin', 'main']); } catch (e) { stop(`Couldn't get the latest version from GitHub.\n${e.stderr ?? e.message}`); }
  const existing = git(['ls-tree', '--name-only', 'FETCH_HEAD', 'src/content/blog/']).split('\n').filter((p) => /\.mdx?$/.test(p));
  const base = git(['rev-parse', 'FETCH_HEAD']);
  for (const p of existing) {
    const id = path.basename(p).replace(/\.mdx?$/, '');
    const other = readParts(git(['show', `${base}:${p}`]).replace(/\r\n?/g, '\n')).props.title;
    if (id === slug || (other && slugify(String(other)) === slug)) stop(`That post is already on the site: ${p}\nEdit it at jmiralva.me/admin. Nothing was sent.`);
  }

  let description = String(values.description ?? props.description ?? '').trim();
  if (!description && process.stdin.isTTY) {
    const ask = createInterface({ input: process.stdin, output: process.stdout });
    description = (await ask.question('\nDescription, one sentence. It shows under the title on the blog page and in search results.\n(Press Return to skip): ')).trim();
    ask.close();
  }
  if (!description) notes.push('No description yet. You can add one in the editor');

  const top = yaml.dump({ title, description }, { lineWidth: -1 });
  const post = `---\n${top}pubDate: ${pubDate}\ndraft: true\n---\n\n${body}\n`;
  const showNotes = () => { if (notes.length) console.log(`\nWorth knowing:\n${[...new Set(notes)].map((n) => `- ${n}`).join('\n')}`); };

  if (values['dry-run']) {
    console.log(`\n${post}`);
    showNotes();
    console.log('\nThis was a trial run. Nothing was sent.');
    return;
  }

  const temp = mkdtempSync(path.join(tmpdir(), 'site-post-'));
  const copy = path.join(temp, 'site');
  try {
    git(['worktree', 'add', '--quiet', '--detach', copy, base]);
    const target = `src/content/blog/${slug}.md`;
    writeFileSync(path.join(copy, target), post);
    const added = [target];
    for (const [source, name] of images) {
      const to = `public/images/${name}`;
      if (existsSync(path.join(copy, to))) stop(`The site already has an image called ${name}. Rename ${path.basename(source)} and try again. Nothing was sent.`);
      mkdirSync(path.join(copy, 'public/images'), { recursive: true });
      let data = readFileSync(source);
      // Same size limits as uploads in the editor. This also removes hidden photo data such as location.
      if (name.endsWith('.webp')) {
        try {
          data = await sharp(data).rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
        } catch (e) { stop(`${path.basename(source)} can't be read as an image: ${e.message}`); }
      }
      writeFileSync(path.join(copy, to), data);
      added.push(to);
    }
    git(['add', '--', ...added], copy);
    git(['commit', '--quiet', '-m', `Add draft post "${title}"`], copy);
    try { git(['push', '--quiet', 'origin', 'HEAD:main'], copy); } catch (e) { stop(`GitHub didn't accept the draft, so nothing was sent. Try again in a moment.\n${e.stderr ?? e.message}`); }
  } finally {
    try { git(['worktree', 'remove', '--force', copy]); } catch { /* it was never created */ }
    rmSync(temp, { recursive: true, force: true });
  }

  console.log('\nSent as a draft. It is not on the site yet, but anyone can read it in the GitHub repo.');
  showNotes();
  console.log('\nTo publish, open it at jmiralva.me/admin, check it, and turn off Draft.\nFrom now on the site\'s copy is the real one: changes to the original file won\'t carry over.');
}

try {
  await main();
} catch (e) {
  if (!(e instanceof Stop) && !String(e.code).startsWith('ERR_PARSE_ARGS')) throw e;
  console.error(`\n${e.message}`);
  process.exitCode = 1;
}

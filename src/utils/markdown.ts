import { Marked } from 'marked';

const marked = new Marked({
  renderer: {
    // Links to other sites open in a new tab
    link({ href, tokens }) {
      const url = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const newTab = /^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${url}"${newTab}>${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

/** Turns a short piece of markdown (links, bold, italics) into HTML, without a <p> around it */
export function inlineMarkdown(text: string) {
  return marked.parseInline(text.trim(), { async: false });
}

/** Turns markdown with several paragraphs into HTML */
export function blockMarkdown(text: string) {
  return marked.parse(text.trim(), { async: false });
}

import { Marked } from 'marked';

const inline = new Marked({
  renderer: {
    // Links in project text go to other sites, so they open in a new tab
    link({ href, tokens }) {
      const url = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

/** Turns a short piece of markdown (links, bold, italics) into HTML, without a <p> around it */
export function inlineMarkdown(text: string) {
  return inline.parseInline(text.trim(), { async: false });
}

/**
 * Markdown -> HTML (markdown-it) e frontmatter (YAML).
 * O conteúdo de src/content é escrito pelo dono do site, então HTML no Markdown é permitido
 * (FAQs com <details>, placeholders <div data-calculator="slug"></div>, links dentro de FAQs etc.).
 */
import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import { parse as parseYaml } from 'yaml';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

// "Juros & Cartão: Como funciona?" -> "juros-cartao-como-funciona"
export function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const md = new MarkdownIt({ html: true, linkify: false, typographer: false }).use(anchor, {
  slugify,
  level: [2, 3, 4],
});

// Tabelas dentro de um wrapper com scroll horizontal no mobile
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

// Links externos abrem em nova aba
const defaultLinkOpen =
  md.renderer.rules.link_open || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  if (/^https?:\/\//i.test(token.attrGet('href') || '')) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

// Imagens com lazy loading
const defaultImage = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('loading', 'lazy');
  tokens[idx].attrSet('decoding', 'async');
  return defaultImage(tokens, idx, options, env, self);
};

// Dentro de citações, cada linha "> ..." vira uma linha própria (callouts com 🔴 ⚠️ ✅)
md.core.ruler.push('blockquote_breaks', (state) => {
  let depth = 0;
  for (const token of state.tokens) {
    if (token.type === 'blockquote_open') depth++;
    else if (token.type === 'blockquote_close') depth--;
    else if (depth > 0 && token.type === 'inline') {
      for (const child of token.children || []) {
        if (child.type === 'softbreak') child.type = 'hardbreak';
      }
    }
  }
});

export function parseMarkdown(content) {
  const body = String(content || '').replace(FRONTMATTER_RE, '');
  return md.render(body).trim();
}

export function extractFrontmatter(content) {
  const match = String(content || '').match(FRONTMATTER_RE);
  if (!match) return {};
  return parseYaml(match[1]) || {};
}

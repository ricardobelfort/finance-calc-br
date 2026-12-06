/**
 * Build Script - gera HTML estático a partir de Markdown
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseMarkdown, extractFrontmatter } from './markdown.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const contentDir = path.join(projectRoot, 'src/content');
const layout = fs.readFileSync(path.join(projectRoot, 'src/templates/layout.html'), 'utf-8');

// Versão dos assets (hash do conteúdo de src/assets): os arquivos têm cache de 1 ano em /assets,
// então o ?v= muda a URL sempre que algum CSS/JS muda e o navegador baixa a versão nova
function hashDirectory(dir) {
  const hash = crypto.createHash('sha1');
  for (const entry of fs.readdirSync(dir, { recursive: true }).sort()) {
    const file = path.join(dir, entry);
    if (fs.statSync(file).isFile()) hash.update(entry).update(fs.readFileSync(file));
  }
  return hash.digest('hex').slice(0, 10);
}
const assetVersion = hashDirectory(path.join(projectRoot, 'src/assets'));
const publicDir = path.join(projectRoot, 'public');
const baseUrl = 'https://www.financecalcbr.com.br';

function toCanonicalUrl(route) {
  const normalizedRoute = route === '/' ? '/' : route;
  return `${baseUrl}${normalizedRoute}`;
}

const AUTHOR = { name: 'Ricardo Belfort' };

const SECTION_LABELS = {
  calculadoras: 'Calculadoras',
  cartao: 'Cartão',
  emprestimos: 'Empréstimos',
  orcamento: 'Orçamento',
  investimentos: 'Investimentos',
  financiamento: 'Financiamento',
  pix: 'PIX',
  trabalho: 'Trabalho e salário',
};

function humanizeSlug(slug) {
  const text = slug.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatSitemapLastmod(date) {
  if (!date) return null;
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

// Criar public se não existir
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Limpar public
fs.rmSync(publicDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const routes = [];
const siteMap = new Map();

function getRouteFromPath(filePath) {
  const relative = path.relative(contentDir, filePath);
  const parts = relative.split(path.sep);
  const filename = parts[parts.length - 1];
  const category = parts[0];
  const name = filename.replace('.md', '');

  let route = '';

  if (category === 'pages' && name === 'index') {
    route = '/';
  } else if (category === 'pages') {
    route = `/${name}`;
  } else if (category === 'calculators') {
    route = `/calculadoras/${name}`;
  } else if (category === 'hubs') {
    route = `/${name}`;
  } else if (category === 'artigos') {
    // Suporta clusters via prefixo no nome do arquivo:
    // cartao-xxx -> /cartao/xxx
    // emprestimos-xxx -> /emprestimos/xxx
    // orcamento-xxx -> /orcamento/xxx
    // investimentos-xxx -> /investimentos/xxx
    const prefixes = ['cartao', 'emprestimos', 'orcamento', 'investimentos', 'pix', 'trabalho'];

    const matched = prefixes.find((p) => name.startsWith(p + '-'));
    if (matched) {
      route = `/${matched}/${name.replace(matched + '-', '')}`;
    } else {
      route = `/financiamento/${name}`;
    }
  }

  return route;
}

function ensureDirectoryExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Garante que a URL da imagem esteja absoluta (necessário para OG/Twitter)
 */
function toAbsoluteUrl(url) {
  if (!url) return `${baseUrl}/assets/images/og-image.png`;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${baseUrl}${normalized}`;
}

function generateHTML(content, frontmatter, route) {
  const title = frontmatter.title || 'Finance Calc BR';
  const description =
    frontmatter.description || 'Calculadoras e guias de finanças pessoais';

  // Frontmatter pode definir image e imageAlt por página
  const image = frontmatter.image || `${baseUrl}/assets/images/og-image.png`;
  const imageAlt = frontmatter.imageAlt || `Finance Calc BR — ${title}`;

  const canonical = toCanonicalUrl(route);
  const bodyClass = frontmatter.bodyClass || '';

  // Author Box só em páginas folha (artigos/calculadoras); hubs e páginas principais têm profundidade <= 1
  const isLeafPage = route.split('/').filter(Boolean).length > 1;
  const updated = formatSitemapLastmod(frontmatter.updated);
  const published = formatSitemapLastmod(frontmatter.date) || updated;
  const reviewedLabel = updated
    ? ` <span style="font-size: 0.9em; opacity: 0.8; font-weight: normal;">| Atualizado em ${updated.split('-').reverse().join('/')}</span>`
    : '';
  const authorBlock = isLeafPage
    ? `
<hr />
<div class="author-box" style="margin-top: 2rem; padding: 1.5rem; background: var(--bg-card); border-radius: 8px; border: 1px solid var(--border);">
  <p style="margin: 0; font-size: 1.1rem; color: var(--text-heading);"><strong>Escrito por ${AUTHOR.name}</strong>${reviewedLabel}</p>
  <p style="margin: 0.5rem 0 0; color: var(--text-body);">Desenvolvedor e entusiasta de educação financeira.</p>
</div>`
    : '';

  // OG/Twitter exigem imagem absoluta
  const ogImage = toAbsoluteUrl(image);

  // Breadcrumbs (HTML + JSON-LD BreadcrumbList)
  const crumbs = [{ name: 'Home', path: '/' }];
  let currentPath = '';
  route
    .split('/')
    .filter(Boolean)
    .forEach((part) => {
      currentPath += '/' + part;
      crumbs.push({ name: SECTION_LABELS[part] || humanizeSlug(part), path: currentPath });
    });
  if (frontmatter.breadcrumb && crumbs.length > 1) crumbs[crumbs.length - 1].name = frontmatter.breadcrumb;
  const breadcrumbs =
    '<nav class="breadcrumbs">' +
    crumbs
      .map((c, idx) =>
        idx === crumbs.length - 1 && idx > 0
          ? `<span>${escapeHtml(c.name)}</span>`
          : `<a href="${c.path}">${escapeHtml(c.name)}</a>`,
      )
      .join(' / ') +
    '</nav>';

  const pageNode = isLeafPage
    ? {
        '@type': 'Article',
        headline: title,
        description,
        url: canonical,
        image: ogImage,
        inLanguage: 'pt-BR',
        ...(published && { datePublished: published }),
        ...(updated && { dateModified: updated }),
        author: { '@type': 'Person', name: AUTHOR.name, url: `${baseUrl}/sobre` },
        publisher: { '@type': 'Organization', name: 'Finance Calc BR', logo: { '@type': 'ImageObject', url: `${baseUrl}/assets/images/logo.svg` } },
        mainEntityOfPage: canonical,
      }
    : { '@type': 'WebPage', name: title, description, url: canonical, image: ogImage, inLanguage: 'pt-BR' };
  const graph = [{ '@type': 'WebSite', name: 'Finance Calc BR', url: toCanonicalUrl('/') }, pageNode];
  if (crumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: c.name,
        item: toCanonicalUrl(c.path),
      })),
    });
  }
  // "<" escapado para o JSON nunca fechar a tag <script>
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');

  return renderTemplate(layout, {
    title: escapeHtml(title),
    description: escapeHtml(description),
    imageAlt: escapeHtml(imageAlt),
    canonical,
    ogType: isLeafPage ? 'article' : 'website',
    ogImage,
    jsonLd,
    bodyClass,
    breadcrumbs,
    content,
    authorBlock,
    year: String(new Date().getFullYear()),
    assetVersion,
  });
}

// Substitui {{chave}} no layout; falha alto se faltar valor, para não publicar "{{x}}" no site
function renderTemplate(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_m, key) => {
    if (!(key in values)) throw new Error(`Template: valor ausente para {{${key}}}`);
    return values[key];
  });
}

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const str = String(text);
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return str.replace(/[&<>"']/g, (m) => map[m]);
}

function processDirectory(dir) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      processDirectory(filePath);
    } else if (file.endsWith('.md')) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const frontmatter = extractFrontmatter(content);
      const route = getRouteFromPath(filePath);

      if (!route) {
        console.warn(`Arquivo ignorado (rota não definida): ${filePath}`);
        return;
      }

      // Parse markdown
      const htmlContent = parseMarkdown(content);

      // Gerar HTML completo
      const fullHtml = generateHTML(htmlContent, frontmatter, route);

      // Determinar arquivo de saída
      let outputPath;
      if (route === '/') {
        outputPath = path.join(publicDir, 'index.html');
      } else {
        outputPath = path.join(publicDir, route.slice(1), 'index.html');
      }

      ensureDirectoryExists(outputPath);
      fs.writeFileSync(outputPath, fullHtml);

      // Registrar rota para sitemap
      routes.push({
        path: route,
        title: frontmatter.title || 'Sem título',
      });

      // mtime não serve: na Vercel todo arquivo é recém-clonado
      const lastmod = formatSitemapLastmod(frontmatter.updated);
      siteMap.set(route, lastmod);

      console.log(`✓ ${filePath} -> ${outputPath}`);
    }
  });
}

// Processar todos os Markdown
processDirectory(contentDir);

// Gerar sitemap.xml
const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(siteMap.entries())
  .map(
    ([route, lastmod]) => `  <url>
    <loc>${toCanonicalUrl(route)}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>weekly</changefreq>
    <priority>${route === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapContent);
console.log(`✓ Sitemap gerado: ${publicDir}/sitemap.xml`);

// Gerar robots.txt
const robotsContent = `User-agent: *
Allow: /
Sitemap: ${baseUrl}/sitemap.xml`;

fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsContent);
console.log(`✓ Robots.txt gerado: ${publicDir}/robots.txt`);

// Copiar assets
function copyAssets(src, dest) {
  if (!fs.existsSync(src)) return;

  fs.cpSync(src, dest, { recursive: true });
  console.log(`✓ Assets copiados: ${src} -> ${dest}`);
}

copyAssets(path.join(projectRoot, 'src/assets/css'), path.join(publicDir, 'assets/css'));
copyAssets(path.join(projectRoot, 'src/assets/js'), path.join(publicDir, 'assets/js'));
copyAssets(path.join(projectRoot, 'src/assets/images'), path.join(publicDir, 'assets/images'));

// Copiar ads.txt (permanece na raiz do site)
const adsPath = path.join(projectRoot, 'ads.txt');
if (fs.existsSync(adsPath)) {
  fs.copyFileSync(adsPath, path.join(publicDir, 'ads.txt'));
  console.log(`✓ ads.txt copiado: ${adsPath} -> ${publicDir}/ads.txt`);
}

console.log('\n✓ Build concluído com sucesso!');
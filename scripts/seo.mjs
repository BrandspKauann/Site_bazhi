import { readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const origin = 'https://www.bazhi.com.br';
const home = origin + '/';
const organization = {
  '@type': 'Organization', '@id': home + '#empresa', name: 'Bazhi', alternateName: 'Bazhi 巴智',
  url: home, logo: home + 'assets/bazhi-logo.png',
  email: 'kauann@bazhi.com.br', telephone: '+5511961358267',
  founder: { '@type': 'Person', name: 'Kauann Pires', url: home + '#sobre-a-bazhi' }
};
const company = { '@id': organization['@id'] };
const site = { '@id': home + '#site' };
// Date of the editorial and structured-data revision. Never use the deploy time.
const revision = '2026-12-18';
const sections = [
  ['/', 'Início', '/assets/hero-office-wide.jpg'],
  ['/solucoes/', 'Soluções', '/solucoes/rotina.webp'],
  ['/economia/', 'Economia', '/economia/planejamento.webp'],
  ['/como-funciona/', 'Como funciona', '/como-funciona/oficina.webp'],
  ['/blog/', 'Blog', null]
];
const text = html => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const newest = dates => dates.map(d => d.slice(0, 10)).sort().at(-1);

function breadcrumbs(url, name, post) {
  const items = [['Início', home]];
  if (post) items.push(['Blog', home + 'blog/']);
  items.push([name, url]);
  return {
    '@type': 'BreadcrumbList', '@id': url + '#caminho',
    itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
  };
}

function structuredData({ route, label, url, title, description, image, post }, html, posts) {
  const page = {
    '@type': route === '/blog/' ? 'CollectionPage' : 'WebPage',
    '@id': url + '#pagina', name: title, description, url, isPartOf: site, inLanguage: 'pt-BR',
    primaryImageOfPage: { '@type': 'ImageObject', url: image }
  };
  const graph = [
    organization,
    { '@type': 'WebSite', ...site, name: 'Bazhi', alternateName: 'Bazhi 巴智', url: home, publisher: company, inLanguage: 'pt-BR' },
    page
  ];
  if (route !== '/') {
    const trail = breadcrumbs(url, label, post);
    graph.push(trail);
    page.breadcrumb = { '@id': trail['@id'] };
  }
  if (route === '/') page.about = company;
  if (route === '/solucoes/') {
    page.mainEntity = {
      '@type': 'Service', name: 'Desenvolvimento de software sob medida', provider: company,
      serviceType: ['CRM sob medida', 'Gestão de serviços', 'Integração de sistemas'], url
    };
    const faq = html.match(/<section [^>]*id="duvidas"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
    const questions = [...faq.matchAll(/<summary>(.*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(([, q, a]) => ({
      '@type': 'Question', name: text(q), acceptedAnswer: { '@type': 'Answer', text: text(a) }
    }));
    if (!questions.length) throw new Error('Perguntas frequentes ausentes em Soluções.');
    page.hasPart = { '@type': 'FAQPage', '@id': url + '#duvidas', name: 'Perguntas frequentes', mainEntity: questions };
  }
  if (route === '/blog/') {
    page.mainEntity = {
      '@type': 'ItemList', numberOfItems: posts.length,
      itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.headline, url: p.url }))
    };
  }
  if (post) page.mainEntity = { '@id': url + '#artigo' };
  return { '@context': 'https://schema.org', '@graph': graph };
}

function articleHTML(html, post) {
  const { thumbnail, ...article } = post;
  article['@id'] = post.url + '#artigo';
  article.mainEntityOfPage = { '@id': post.url + '#pagina' };
  article.publisher = { ...post.publisher, ...company, url: home, logo: organization.logo };
  article.author = { ...post.author, url: post.author.url || home + 'blog/' };
  const date = post.datePublished.slice(0, 10);
  const visibleDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(date));
  return html
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + json(article) + '</script>')
    .replace('<h1>', '<h1 id="titulo-artigo">')
    .replace('<article class="r-copy">', '<article class="r-copy" aria-labelledby="titulo-artigo">')
    .replace(/<aside class="r-toc">([\s\S]*?)<\/aside>/, '<nav class="r-toc" aria-label="Nesta reportagem">$1</nav>')
    .replace(/<p class="r-by">([^<]+)<\/p>/, (_, by) => '<p class="r-by">' + by + ' · <time datetime="' + date + '">' + visibleDate + '</time></p>');
}

function headTags(page, html, posts) {
  const { route, title, description, url, image, post } = page;
  const tags = [
    '<meta name="robots" content="max-image-preview:large">',
    '<link rel="preload" href="/assets/fontes/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/assets/fontes/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>'
  ];
  if (route === '/') tags.push(
    '<link rel="preload" href="/assets/hero-office-mobile.jpg" as="image" media="(max-width: 480px)" fetchpriority="high">',
    '<link rel="preload" href="/assets/hero-office-wide.jpg" as="image" media="(min-width: 481px)" fetchpriority="high">'
  );
  const social = {
    'og:site_name': 'Bazhi', 'og:locale': 'pt_BR', 'og:type': post ? 'article' : 'website',
    'og:title': title, 'og:description': description, 'og:url': url, 'og:image': image,
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': image
  };
  for (const [key, value] of Object.entries(social)) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    if (!html.includes('<meta ' + attr + '="' + key + '"')) tags.push('<meta ' + attr + '="' + key + '" content="' + escape(value) + '">');
  }
  tags.push('<script type="application/ld+json" id="bazhi-seo">' + json(structuredData(page, html, posts)) + '</script>');
  return '<!-- Bazhi SEO -->\n' + tags.join('\n') + '\n<!-- /Bazhi SEO -->\n';
}

async function combinations(dir) {
  // Same illustrative inputs as the article about Cláudia. No customer data.
  const tools = [['CRM', 650], ['Agenda', 200], ['Ordens de serviço', 450], ['Assinatura eletrônica', 300], ['Financeiro', 400]];
  const rows = [];
  for (let mask = 1; mask < 2 ** tools.length; mask++) {
    const group = tools.filter((_, i) => mask & (1 << i));
    const monthly = group.reduce((sum, [, cost]) => sum + cost, 0);
    rows.push([group.length, group.map(([tool]) => tool).join(' + '), monthly, monthly * 12]);
  }
  rows.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  const header = 'Licenças;Ferramentas do exemplo;Mensal (R$);Anual (R$)';
  await writeFile(path.join(dir, 'economia/combinacoes.csv'), '\uFEFF' + header + '\r\n' + rows.map(r => r.join(';')).join('\r\n') + '\r\n');
  const html = await readFile(path.join(dir, 'economia/index.html'), 'utf8');
  for (let n = 1; n <= tools.length; n++) {
    const totals = rows.filter(row => row[0] === n).map(row => row[3]);
    const cells = [totals[0], totals.at(-1)].map(value => '<td>R$ ' + value.toLocaleString('pt-BR') + '</td>').join('');
    if (!html.includes('<th scope="row">' + n + '</th>' + cells)) throw new Error('Confira o exemplo de ' + n + ' licenças.');
  }
}

export async function buildSEO(dir, posts) {
  const pages = sections.map(([route, label, cover]) => ({
    route, label, url: origin + route, image: cover ? origin + cover : posts[0].image,
    modified: route === '/blog/' ? newest([revision, ...posts.map(p => p.datePublished)]) : revision
  }));
  for (const post of posts) {
    pages.push({
      route: new URL(post.url).pathname, label: post.headline, url: post.url, image: post.image, post,
      modified: newest([revision, post.datePublished, post.dateModified || post.datePublished])
    });
  }
  const titles = new Set(), descriptions = new Set(), urls = new Set();
  for (const page of pages) {
    const file = path.join(dir, page.route, 'index.html');
    const source = await readFile(file, 'utf8');
    let html = source.replace(/<!-- Bazhi SEO -->[\s\S]*?<!-- \/Bazhi SEO -->\s*/g, '')
      .replace(/\s*<meta charset="utf-8">\s*/i, '\n')
      .replace(/<head>\s*/i, '<head>\n<meta charset="utf-8">\n');
    const title = text(html.match(/<title>(.*?)<\/title>/i)?.[1] ?? '');
    const description = text(html.match(/<meta name="description" content="([^"]+)"/i)?.[1] ?? '');
    if (!title || titles.has(title) || !description || descriptions.has(description) ||
        urls.has(page.url) || !html.includes('<link rel="canonical" href="' + page.url + '">') ||
        html.match(/<link rel="canonical"/gi)?.length !== 1 || html.match(/<h1\b/gi)?.length !== 1 ||
        html.match(/<title>/gi)?.length !== 1 || html.match(/<meta name="description"/gi)?.length !== 1 ||
        /<meta [^>]*noindex/i.test(html)) {
      throw new Error('Revise o título, a descrição, o H1 e a indexação de ' + page.url);
    }
    titles.add(title);
    descriptions.add(description);
    urls.add(page.url);
    await access(path.join(dir, new URL(page.image).pathname));
    if (page.post) html = articleHTML(html, page.post);
    const tags = headTags({ ...page, title, description }, html, posts);
    html = html.replace('</head>', () => tags + '</head>');
    if (source !== html) await writeFile(file, html);
  }
  await combinations(dir);
  const entries = pages.map(({ url, modified, image }) =>
    '  <url>\n    <loc>' + escape(url) + '</loc>\n    <lastmod>' + modified + '</lastmod>\n' +
    '    <image:image><image:loc>' + escape(image) + '</image:loc></image:image>\n  </url>');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    entries.join('\n') + '\n</urlset>\n';
  await writeFile(path.join(dir, 'sitemap.xml'), xml);
}

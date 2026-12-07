import { readdir, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'public');
const blogDir = path.join(publicDir, 'blog');
const origin = 'https://www.bazhi.com.br';

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function card(post,index){
  const href=post.url.replace('https://www.bazhi.com.br','');
  const cover=post.image.replace('https://www.bazhi.com.br','');
  const minutes=/^PT(\d+)M$/.exec(post.timeRequired)?.[1];
  return `<a class="story-card" href="${esc(href)}">
        <span class="story-photo"><img src="${esc(cover)}" width="2048" height="768" alt="" ${index?'loading="lazy"':'fetchpriority="high"'}></span>
        <div class="story-summary"><small>${esc(post.articleSection)}${minutes?' · '+minutes+' min de leitura':''}</small>
          <h2>${esc(post.headline)}</h2><p>${esc(post.description)}</p>
          <span class="story-read">Ler reportagem <span aria-hidden="true">→</span></span>
        </div></a>`;
}

const posts = [];
for (const entry of await readdir(blogDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = path.join(blogDir, entry.name, 'index.html');
  const html = await readFile(file, 'utf8');
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  const post = JSON.parse(json ?? 'null');
  if (!post || post['@type'] !== 'BlogPosting' || !post.headline || !post.description ||
      !post.image || !post.datePublished || post.url !== origin + '/blog/' + entry.name + '/') {
    throw new Error('Metadados de reportagem incompletos em ' + file);
  }
  const image = new URL(post.image);
  if (image.origin !== origin) throw new Error('A capa deve pertencer ao site em ' + file);
  await access(path.join(publicDir, image.pathname));
  posts.push(post);
}
posts.sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.headline.localeCompare(b.headline, 'pt-BR'));
const template = await readFile(path.join(root, 'blog-modelo/acervo.html'), 'utf8');
await writeFile(path.join(blogDir, 'index.html'), template.replace('<!-- artigos -->', posts.map(card).join('\n')));

const sitemapFile = path.join(publicDir, 'sitemap.xml');
const sitemap = await readFile(sitemapFile, 'utf8');
const base = sitemap.replace(/\s*<url>\s*<loc>https:\/\/www\.bazhi\.com\.br\/blog\/[^<]*<\/loc>\s*<\/url>/g, '');
const entries = [origin + '/blog/', ...posts.map(post => post.url)]
  .map(url => '  <url><loc>' + esc(url) + '</loc></url>').join('\n');
await writeFile(sitemapFile, base.replace('</urlset>', entries + '\n</urlset>'));

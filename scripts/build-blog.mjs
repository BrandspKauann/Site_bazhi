import { buildSEO } from './seo.mjs';
import { readdir, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'public');
const blogDir = path.join(publicDir, 'blog');
const origin = 'https://www.bazhi.com.br';

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function card(post,index){
  const href=post.url.replace('https://www.bazhi.com.br','');
  const cover = post.thumbnail;
  const minutes=/^PT(\d+)M$/.exec(post.timeRequired)?.[1];
  return `<a class="story-card" href="${esc(href)}">
        <span class="story-photo"><img src="${esc(cover)}" width="640" height="360" alt="" ${index?'loading="lazy"':'fetchpriority="high"'}></span>
        <div class="story-summary"><small>${esc(post.articleSection)}${minutes?' · '+minutes+' min de leitura':''}</small>
          <h2>${esc(post.headline)}</h2><p>${esc(post.description)}</p>
          <span class="story-read">Ler reportagem <span aria-hidden="true">→</span></span>
        </div></a>`;
}

// Keep the full-resolution originals outside the public directory.
const originalsDir = path.join(root, 'blog-modelo/capas');
const coversDir = path.join(publicDir, 'assets/blog');
for (const source of await readdir(originalsDir)) {
  if (!source.endsWith('.png')) continue;
  await sharp(path.join(originalsDir, source))
    .resize({ width: 2048, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(path.join(coversDir, path.parse(source).name + '.webp'));
}

const diagnosticButton = '<button class="bz-action" type="button" data-diagnostico>Receber diagnóstico grátis <span aria-hidden="true">→</span></button>';

function withDiagnostic(html, button) {
  const block = /<section class="bz-call">[\s\S]*?<\/section>\s*/g;
  const action = /<(a|button)\b[^>]*\bclass="bz-action"[^>]*>[\s\S]*?<\/\1>/;
  const fallback = `<section class="bz-call"><div class="bz-inner"><div>
    <h2>Quanto sua empresa pode economizar com software próprio?</h2>
    <p>Conte o que sua equipe usa hoje para receber um diagnóstico gratuito da Bazhi.</p>
  </div>${button}</div></section>`;
  const existing = html.match(block)?.[0].trim();
  const cta = existing && action.test(existing) ? existing.replace(action, button) : fallback;
  const withoutCta = html.replace(block, '');
  const article = /(<article\b[^>]*class="r-copy"[^>]*>[\s\S]*?)<\/article>/;
  if (!article.test(withoutCta)) throw new Error('A reportagem precisa de uma coluna de leitura r-copy.');
  return withoutCta.replace(article, (_, body) => body.trimEnd() + '\n' + cta + '\n</article>');
}

const posts = [];
for (const entry of await readdir(blogDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = path.join(blogDir, entry.name, 'index.html');
  const source = await readFile(file, 'utf8');
  const html = withDiagnostic(source, diagnosticButton);
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  const post = JSON.parse(json ?? 'null');
  if (!post || post['@type'] !== 'BlogPosting' || !post.headline || !post.description ||
      !post.image || !post.datePublished || post.url !== origin + '/blog/' + entry.name + '/') {
    throw new Error('Metadados de reportagem incompletos em ' + file);
  }
  if (typeof post.headline !== 'string' || !post.headline.trim() || [...post.headline].length > 55) {
    throw new Error('O título do artigo deve ter de 1 a 55 caracteres em ' + file);
  }
  if (!/<title>[^<]*<\/title>/i.test(html)) throw new Error('Falta o elemento title em ' + file);
  const page = html.replace(/<title>[^<]*<\/title>/i, () => '<title>' + esc(post.headline) + '</title>');
  if (page !== source) await writeFile(file, page);
  const image = new URL(post.image);
  if (image.origin !== origin) throw new Error('A capa deve pertencer ao site em ' + file);
  await access(path.join(publicDir, image.pathname));
  // Use a lighter image on archive cards, preserving the editorial framing.
  post.thumbnail = '/assets/blog/' + entry.name + '-mini.webp';
  await sharp(path.join(publicDir, image.pathname))
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(publicDir, post.thumbnail));
  posts.push(post);
}
posts.sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.headline.localeCompare(b.headline, 'pt-BR'));
const template = await readFile(path.join(root, 'blog-modelo/acervo.html'), 'utf8');
await writeFile(path.join(blogDir, 'index.html'), template.replace('<!-- artigos -->', posts.map(card).join('\n')));

const insightTag = (await readFile(new URL('./linkedin-insight.html', import.meta.url), 'utf8')).trimEnd();
const existingInsightTag = /<!-- LinkedIn Insight Tag -->[\s\S]*?<!-- End LinkedIn Insight Tag -->\s*/g;

const openaiPixel = (await readFile(new URL('./openai-pixel.html', import.meta.url), 'utf8')).trimEnd();
const existingOpenaiPixel = /<!-- OpenAI Pixel -->[\s\S]*?<!-- End OpenAI Pixel -->\s*/g;

async function installTrackingTags(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await installTrackingTags(file);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const source = await readFile(file, 'utf8');
      if (!/<head\b[^>]*>/i.test(source)) throw new Error('Página sem head: ' + file);
      if (!/<\/body>/i.test(source)) throw new Error('Página sem fechamento de body: ' + file);
      const html = source
        .replace(/<a\b[^>]*\bclass="whatsapp-float"[^>]*>/gi, tag =>
          tag.replace(/href="[^"]*"/i, 'href="https://api.whatsapp.com/send?phone=5511961358267&amp;text=Tenho%20interesse%20na%20solu%C3%A7%C3%A3o%20da%20Bazhi"'))
        .replace(existingInsightTag, '')
        .replace(existingOpenaiPixel, '')
        .replace(/<!-- Apollo Website Tracker -->[\s\S]*?<!-- End Apollo Website Tracker -->\s*/g, '')
        .replace(/<head\b[^>]*>\s*/i, head => head.trimEnd() + '\n' + openaiPixel + '\n' + "<!-- Apollo Website Tracker -->\n<script>function initApollo(){var n=Math.random().toString(36).substring(7),o=document.createElement(\"script\");\no.src=\"https://assets.apollo.io/micro/website-tracker/tracker.iife.js?nocache=\"+n,o.async=!0,o.defer=!0,\no.onload=function(){window.trackingFunctions.onLoad({appId:\"6b25af58882de30018fb46c6\"})},\ndocument.head.appendChild(o)}initApollo();</script>\n<!-- End Apollo Website Tracker -->" + '\n')
        .replace(/<\/body>/i, () => insightTag + '\n</body>');
      if (html !== source) await writeFile(file, html);
    }
  }
}

await installTrackingTags(publicDir);
await buildSEO(publicDir, posts);

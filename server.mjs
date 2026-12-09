import { respond, handleSubmission } from './lib/formulario.mjs';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.join(projectRoot, 'public');
const dataRoot = process.env.BAZHI_DATA_DIR || path.join(projectRoot, '.bazhi-data', 'diagnosticos');
const port = Number(process.env.PORT ?? 3000);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8'
};

async function saveLocal(id, fields) {
  await mkdir(dataRoot, { recursive: true, mode: 0o700 });
  const target = path.join(dataRoot, id + '.json');
  const pending = path.join(dataRoot, randomUUID() + '.tmp');
  await writeFile(pending, JSON.stringify({ id, criadoEm: new Date().toISOString(), ...fields }, null, 2), {
    encoding: 'utf8', flag: 'wx', mode: 0o600
  });
  try {
    // Link a complete record once, even when the browser retries the same request.
    await link(pending, target);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const existing = JSON.parse(await readFile(target, 'utf8'));
    if (!Object.keys(fields).every(key => existing[key] === fields[key])) {
      return 409;
    }
    return 200;
  } finally {
    await unlink(pending);
  }
  return 201;
}

async function serve(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return respond(res, 400, { erro: 'Endereço inválido.' });
  }
  if (pathname === '/api/diagnosticos') return handleSubmission(req, res, saveLocal);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return respond(res, 405, { erro: 'Método indisponível.' });
  }
  if (/[\\:\0]/u.test(pathname) || pathname.split('/').some(part => part.startsWith('.'))) {
    return respond(res, 404, { erro: 'Página não encontrada.' });
  }
  if (pathname === '/formulario' || pathname === '/formulario/') pathname = '/';
  const file = path.resolve(publicRoot, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
  if (!file.startsWith(publicRoot + path.sep)) return respond(res, 404, { erro: 'Página não encontrada.' });
  let metadata;
  try {
    metadata = await stat(file);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
  }
  if (!metadata?.isFile()) return respond(res, 404, { erro: 'Página não encontrada.' });
  res.writeHead(200, {
    'Content-Type': mimeTypes[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': metadata.size,
    'Cache-Control': 'no-cache'
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

const server = createServer((req, res) => {
  serve(req, res).catch(error => {
    console.error('Falha ao atender solicitação:', error.code || error.name);
    if (!res.headersSent) respond(res, 500, { erro: 'Não foi possível concluir a solicitação. Tente novamente.' });
    else res.destroy();
  });
});
server.on('error', error => {
  console.error('Falha ao iniciar o servidor da Bazhi:', error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Bazhi disponível em http://localhost:' + server.address().port);
});

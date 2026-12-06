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

function respond(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

async function handleSubmission(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { erro: 'Use POST para registrar uma solicitação.' });
  }
  if (req.headers.origin) {
    let origin;
    try {
      origin = new URL(req.headers.origin);
    } catch {
      return respond(res, 403, { erro: 'Origem inválida.' });
    }
    if (!['http:', 'https:'].includes(origin.protocol) || origin.host !== req.headers.host) {
      return respond(res, 403, { erro: 'Abra o formulário pelo site da Bazhi.' });
    }
  }
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return respond(res, 415, { erro: 'O formulário deve ser enviado em JSON.' });
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16_384) return respond(res, 413, { erro: 'Reduza o tamanho da descrição.' });
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return respond(res, 400, { erro: 'Envie um formulário válido.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return respond(res, 400, { erro: 'Envie um formulário válido.' });
  }

  const limits = { nome: 100, empresa: 140, email: 254, celular: 30, dor: 80 };
  const fields = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = body[key] ?? '';
    if (typeof value !== 'string' || value.length > limit || !value.trim()) {
      return respond(res, 422, { erro: 'Revise o campo ' + key + ' para continuar.', campo: key });
    }
    fields[key] = value.trim();
  }
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i.test(fields.email)) {
    return respond(res, 422, { erro: 'Informe um e-mail válido para contato.', campo: 'email' });
  }
  const digits = fields.celular.replace(/\D/g, '');
  if (!/^\+?[0-9() .-]+$/.test(fields.celular) || digits.length < 10 || digits.length > 15) {
    return respond(res, 422, { erro: 'Informe seu celular com o DDD.', campo: 'celular' });
  }
  const dores = ["Dependência com ferramentas e agências","Alto custo com ferramentas","Falta de personalização","Outro"];
  if (!dores.includes(fields.dor)) {
    return respond(res, 422, { erro: 'Escolha uma das opções da lista.', campo: 'dor' });
  }
  const id = body.id ?? randomUUID();
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return respond(res, 422, { erro: 'Atualize a página e tente novamente.' });
  }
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
    if (!Object.keys(limits).every(key => existing[key] === fields[key])) {
      return respond(res, 409, { erro: 'Os dados mudaram. Confira o formulário e envie novamente.' });
    }
    return respond(res, 200, { id });
  } finally {
    await unlink(pending);
  }
  return respond(res, 201, { id });
}

async function serve(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return respond(res, 400, { erro: 'Endereço inválido.' });
  }
  if (pathname === '/api/diagnosticos') return handleSubmission(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return respond(res, 405, { erro: 'Método indisponível.' });
  }
  if (/[\\:\0]/u.test(pathname) || pathname.split('/').some(part => part.startsWith('.'))) {
    return respond(res, 404, { erro: 'Página não encontrada.' });
  }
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

import { resumo } from '../public/cotacao.mjs';
import { randomUUID } from 'node:crypto';

export function respond(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

export async function handleSubmission(req, res, save) {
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
  const incoming = req.body === undefined ? req : [Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body))];
  for await (const chunk of incoming) {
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
  if (body.cotacao !== undefined) {
    fields.cotacao = resumo(body.cotacao);
    if (!fields.cotacao) return respond(res, 422, { erro: 'Revise a cotação e tente novamente.' });
  }
  const id = body.id ?? randomUUID();
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return respond(res, 422, { erro: 'Atualize a página e tente novamente.' });
  }
  const status = await save(id, fields);
  if (status === 409) return respond(res, 409, { erro: 'Confira os dados e envie novamente.' });
  return respond(res, status, { id });
}

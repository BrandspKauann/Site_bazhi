import { respond } from '../lib/formulario.mjs';
import { pollWhatsApp, workerAuthorized } from '../lib/whatsapp.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return respond(res, 405, {});
  if (!workerAuthorized(req.headers.authorization)) return respond(res, 401, {});
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return respond(res, 400, {}); }
  if (!body || typeof body.claim !== 'boolean') return respond(res, 400, {});
  const { result } = body;
  if (result !== undefined && (!result || !/^[0-9a-f-]{36}$/i.test(result.id ?? '') ||
      !['accepted','uncertain'].includes(result.state))) return respond(res, 400, {});
  try { return respond(res, 200, { job: await pollWhatsApp(body) }); }
  catch { return respond(res, 503, {}); }
}

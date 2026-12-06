import { retryPending } from '../lib/contatos.mjs';
import { respond } from '../lib/formulario.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {});
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) {
    return respond(res, 401, {});
  }
  try {
    await retryPending();
    return respond(res, 200, { ok: true });
  } catch {
    return respond(res, 503, { ok: false });
  }
}

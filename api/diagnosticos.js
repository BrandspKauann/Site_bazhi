import { handleSubmission, respond } from '../lib/formulario.mjs';
import { saveLead } from '../lib/contatos.mjs';

export default async function handler(req, res) {
  try {
    return await handleSubmission(req, res, saveLead);
  } catch {
    return respond(res, 503, { erro: 'Não foi possível confirmar seu pedido. Tente novamente.' });
  }
}

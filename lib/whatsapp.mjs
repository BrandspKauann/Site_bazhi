import { timingSafeEqual } from 'node:crypto';
import { database } from './contatos.mjs';

let schema;
function ensureQueue(db) {
  return schema ??= db.query(`CREATE TABLE IF NOT EXISTS bazhi_whatsapp_outbox (
    lead_id uuid PRIMARY KEY, state text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now(), claimed_at timestamptz
  )`).catch(error => { schema = undefined; throw error; });
}

export function workerAuthorized(header, key = process.env.BAZHI_WHATSAPP_WORKER_KEY) {
  if (!/^[a-f0-9]{64}$/.test(key ?? '') || typeof header !== 'string' || header.length !== 71) return false;
  const provided = Buffer.from(header);
  const expected = Buffer.from('Bearer ' + key);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function insertQueuedLead(id, values) {
  const db = database();
  await ensureQueue(db);
  return db.query(`WITH novo AS (
    INSERT INTO diagnosticos (id,nome,empresa,email,celular,dor)
    VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING RETURNING id
  ) INSERT INTO bazhi_whatsapp_outbox (lead_id) SELECT id::uuid FROM novo`, [id, ...values]);
}

export async function pollWhatsApp({ claim, result }) {
  const db = database();
  await ensureQueue(db);
  if (result) await db.query(`UPDATE bazhi_whatsapp_outbox SET state=$2
    WHERE lead_id=$1 AND state IN ('sending','uncertain')`, [result.id, result.state]);
  if (!claim) return null;
  await db.query(`UPDATE bazhi_whatsapp_outbox SET state='uncertain'
    WHERE state='sending' AND claimed_at < now() - interval '2 minutes'`);
  const { rows: [lead] } = await db.query(`WITH candidate AS (
    SELECT lead_id FROM bazhi_whatsapp_outbox WHERE state='pending'
    ORDER BY created_at,lead_id LIMIT 1 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE bazhi_whatsapp_outbox q SET state='sending',claimed_at=now()
    FROM candidate c WHERE q.lead_id=c.lead_id RETURNING q.lead_id
  ) SELECT d.id,d.nome,d.empresa,d.email,d.celular,d.dor
    FROM claimed c JOIN diagnosticos d ON d.id::text=c.lead_id::text`);
  return lead ?? null;
}

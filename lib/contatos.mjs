import { insertQueuedLead } from './whatsapp.mjs';
import pg from 'pg';
import nodemailer from 'nodemailer';

const mailbox = 'kauann@bazhi.com.br';
let pool;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL ausente');
  return pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 8000 });
}

export async function notify(id, cotacao) {
  const db = await database().connect();
  try {
    await db.query('BEGIN');
    const { rows: [lead] } = await db.query(
      'SELECT * FROM diagnosticos WHERE id=$1 AND email_enviado_em IS NULL FOR UPDATE SKIP LOCKED', [id]);
    if (lead) {
      let sent = false;
      try {
        if (!process.env.SMTP_PASS) throw new Error('Falta configurar SMTP');
        const sender = process.env.SMTP_USER || mailbox;
        const smtp = nodemailer.createTransport({
          host: 'smtp.hostinger.com', port: 465, secure: true,
          auth: { user: sender, pass: process.env.SMTP_PASS },
          connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 12000
        });
        await smtp.sendMail({
          from: sender, to: mailbox, replyTo: lead.email,
          subject: 'Novo diagnóstico Bazhi — ' + lead.empresa.replace(/[\r\n]/g, ' '),
          messageId: '<' + lead.id + '@bazhi.com.br>',
          text: ['Nome: ' + lead.nome, 'Empresa: ' + lead.empresa, 'E-mail: ' + lead.email,
            'Celular: ' + lead.celular, 'Maior dor: ' + lead.dor,
            ...(cotacao ? ['', 'Cotação Online', cotacao] : [])].join('\n')
        });
        sent = true;
      } catch (error) {
        console.error('Notificação SMTP pendente', id, error.code || 'CONFIG', error.responseCode || '', error.command || '');
      }
      await db.query('UPDATE diagnosticos SET tentativas_email=tentativas_email+1, email_enviado_em=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1', [id, sent]);
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export async function saveLead(id, fields) {
  const names = ['nome', 'empresa', 'email', 'celular', 'dor'];
  const db = database();
  const values = names.map(name => fields[name]);
  const result = process.env.BAZHI_WHATSAPP_WORKER_KEY
    ? await insertQueuedLead(id, values)
    : await db.query('INSERT INTO diagnosticos (id,nome,empresa,email,celular,dor) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING',
    [id, ...values]);
  if (!result.rowCount) {
    const { rows: [previous] } = await db.query('SELECT nome,empresa,email,celular,dor FROM diagnosticos WHERE id=$1', [id]);
    if (!previous || names.some(name => fields[name] !== previous[name])) return 409;
  }
  await notify(id, fields.cotacao);
  return result.rowCount ? 201 : 200;
}

export async function retryPending() {
  const {rows} = await database().query('SELECT id FROM diagnosticos WHERE email_enviado_em IS NULL ORDER BY tentativas_email, criado_em LIMIT 3');
  await Promise.all(rows.map(row => notify(row.id)));
}

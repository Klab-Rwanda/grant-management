import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const PORT = Number(process.env.EMAIL_SERVER_PORT || 3001);

function loadEnvConfig() {
  const config = {
    GMAIL_USER: process.env.GMAIL_USER || '',
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD || '',
    GMAIL_CATCHALL_TO: process.env.GMAIL_CATCHALL_TO || '',
  };

  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key in config && val) {
        config[key] = val;
      }
    }
  }

  const cleanPass = config.GMAIL_APP_PASSWORD.replace(/\s+/g, '');
  const isPlaceholderUser = !config.GMAIL_USER || config.GMAIL_USER === 'your.email@gmail.com';
  const isPlaceholderPass = !cleanPass || cleanPass === 'xxxxxxxxxxxxxxxx';

  return {
    gmailUser: isPlaceholderUser ? '' : config.GMAIL_USER,
    gmailAppPassword: isPlaceholderPass ? '' : cleanPass,
    catchAllTo: config.GMAIL_CATCHALL_TO || '',
    configured: !isPlaceholderUser && !isPlaceholderPass,
  };
}

function escapeHtml(str = '') {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br />');
}

function buildHtmlEmail({ subject, body, originalRecipient, redirected, actionUrl, actionLabel }) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F7F5F0; padding:24px; color:#16213A;">
      <div style="max-width:600px; margin:0 auto; background:#FFFFFF; border:1px solid #DDD8CC; border-radius:8px; overflow:hidden;">
        <div style="background:#16213A; color:#FFFFFF; padding:16px 24px; font-size:15px; font-weight:600;">
          Grant Ledger
        </div>
        <div style="padding:24px; font-size:14px; line-height:1.6;">
          ${redirected ? `<p style="background:#FBF0D9; border:1px solid #F4DCAC; color:#7A4A00; padding:10px 12px; border-radius:6px; font-size:12px; margin-top:0;"><strong>Demo Catch-All Routing:</strong> Originally addressed to <code>${escapeHtml(originalRecipient)}</code> (a sample <code>.example</code> address).</p>` : ''}
          <h2 style="margin:0 0 12px 0; font-size:18px; color:#16213A;">${escapeHtml(subject)}</h2>
          <div style="color:#3E4A63;">${escapeHtml(body)}</div>
          ${actionUrl ? `<p style="margin-top:24px;"><a href="${escapeHtml(actionUrl)}" style="display:inline-block; background:#0E6466; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:6px; font-weight:600; font-size:13px;">${escapeHtml(actionLabel || 'Open in Grant Ledger')}</a></p>` : ''}
        </div>
        <div style="background:#FAF9F5; border-top:1px solid #DDD8CC; padding:12px 24px; font-size:11px; color:#5A6275;">
          Sent via Grant Ledger local Gmail SMTP relay.
        </div>
      </div>
    </div>
  `;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/email/status') {
    const cfg = loadEnvConfig();
    return sendJson(res, 200, {
      serverUp: true,
      configured: cfg.configured,
      gmailUser: cfg.gmailUser || null,
      catchAllTo: cfg.catchAllTo || cfg.gmailUser || null,
      envFileExists: fs.existsSync(envPath),
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/email/config') {
    try {
      const payload = await readJsonBody(req);
      const gmailUser = String(payload.gmailUser || '').trim();
      const rawPass = String(payload.gmailAppPassword || '').trim();
      const cleanPass = rawPass.replace(/\s+/g, '');
      const catchAllTo = String(payload.catchAllTo || '').trim() || gmailUser;

      if (!gmailUser || !gmailUser.includes('@')) {
        return sendJson(res, 400, { ok: false, reason: 'Please enter a valid Gmail address.' });
      }
      if (!cleanPass || cleanPass.length < 8) {
        return sendJson(res, 400, {
          ok: false,
          reason: 'Please enter your 16-character Google App Password (from myaccount.google.com/apppasswords).',
        });
      }

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: cleanPass,
        },
      });

      await transporter.verify();

      const envContent = [
        '# Gmail SMTP configuration (generated from Grant Ledger UI)',
        `GMAIL_USER=${gmailUser}`,
        `GMAIL_APP_PASSWORD=${cleanPass}`,
        `GMAIL_CATCHALL_TO=${catchAllTo}`,
        '',
      ].join('\n');

      fs.writeFileSync(envPath, envContent, 'utf8');

      return sendJson(res, 200, {
        ok: true,
        configured: true,
        gmailUser,
        catchAllTo,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gmail verification failed';
      const friendly = msg.includes('535') || msg.includes('Username and Password')
        ? 'Google rejected the login. Make sure 2-Step Verification is ON and you are using a 16-character Google App Password (not your regular Gmail password).'
        : msg;
      return sendJson(res, 200, {
        ok: false,
        reason: friendly,
      });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/email/send') {
    try {
      const payload = await readJsonBody(req);
      const cfg = loadEnvConfig();

      if (!cfg.configured) {
        return sendJson(res, 200, {
          ok: false,
          mode: 'OUTBOX_ONLY',
          reason: 'Gmail credentials are not configured in .env yet (GMAIL_USER and GMAIL_APP_PASSWORD).',
        });
      }

      const rawTo = String(payload.to || '').trim();
      if (!rawTo) {
        return sendJson(res, 400, { ok: false, mode: 'FAILED', reason: 'Missing recipient email.' });
      }

      const isExampleDomain = rawTo.toLowerCase().endsWith('.example') || rawTo.toLowerCase().endsWith('@example.com');
      const catchAll = cfg.catchAllTo || cfg.gmailUser;
      const actualRecipient = isExampleDomain ? catchAll : rawTo;

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: cfg.gmailUser,
          pass: cfg.gmailAppPassword,
        },
      });

      const origin = payload.appOrigin || 'http://localhost:5174';
      const fullActionUrl = payload.actionLink
        ? (payload.actionLink.startsWith('http') ? payload.actionLink : `${origin}${payload.actionLink}`)
        : '';

      const subject = isExampleDomain
        ? `[Demo → ${rawTo}] ${payload.subject || 'Grant Ledger Notification'}`
        : (payload.subject || 'Grant Ledger Notification');

      const info = await transporter.sendMail({
        from: `"Grant Ledger" <${cfg.gmailUser}>`,
        to: actualRecipient,
        replyTo: cfg.gmailUser,
        subject,
        text: isExampleDomain
          ? `[Demo Catch-All Routing: originally addressed to ${rawTo}]\n\n${payload.body || ''}${fullActionUrl ? `\n\n${payload.actionLabel || 'Open'}: ${fullActionUrl}` : ''}`
          : `${payload.body || ''}${fullActionUrl ? `\n\n${payload.actionLabel || 'Open'}: ${fullActionUrl}` : ''}`,
        html: buildHtmlEmail({
          subject: payload.subject || 'Grant Ledger Notification',
          body: payload.body || '',
          originalRecipient: rawTo,
          redirected: isExampleDomain,
          actionUrl: fullActionUrl,
          actionLabel: payload.actionLabel,
        }),
      });

      return sendJson(res, 200, {
        ok: true,
        mode: 'GMAIL_SMTP',
        messageId: info.messageId,
        deliveredTo: actualRecipient,
        redirectedFromExample: isExampleDomain,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP delivery failed';
      return sendJson(res, 200, {
        ok: false,
        mode: 'FAILED',
        reason: msg,
      });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  const cfg = loadEnvConfig();
  console.log(`[EmailServer] Listening on http://localhost:${PORT} (Gmail SMTP: ${cfg.configured ? `configured as ${cfg.gmailUser}` : 'not configured yet — add .env'})`);
});

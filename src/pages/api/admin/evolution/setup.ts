import type { NextApiRequest, NextApiResponse } from 'next';
import { env } from '~/env';

// Idempotent setup endpoint for Evolution API
// - Ensures instance exists
// - Ensures webhook configured (v2 first, fallback to v1)
// - Returns connection status and current webhook config

const EVENTS = [
  'messages.upsert',
  'messages.update',
  'connection.update',
  'qrcode.updated',
];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const baseUrl = env.EVOLUTION_API_URL;
  const apiKey = env.EVOLUTION_API_KEY;
  const instance = env.EVOLUTION_INSTANCE ?? 'pixme';
  const appUrl = env.NEXTAUTH_URL;
  const webhookUrl = `${appUrl?.replace(/\/$/, '')}/api/webhooks/evolution`;
  const secret = process.env.EVOLUTION_WEBHOOK_SECRET;

  if (!baseUrl || !apiKey) {
    return res.status(400).json({ error: 'Missing EVOLUTION_API_URL or EVOLUTION_API_KEY' });
  }

  const headers = (): HeadersInit => ({ apikey: apiKey, 'Content-Type': 'application/json' });

  const results: Record<string, any> = {};

  try {
    // 1) Fetch instances
    const rFetch = await fetch(`${baseUrl}/instance/fetchInstances`, { headers: headers() });
    const fetchOk = rFetch.ok;
    const instances = fetchOk ? await rFetch.json().catch(() => []) : [];
    results.fetchInstances = { ok: fetchOk, count: Array.isArray(instances) ? instances.length : 0, instances };

    const exists = Array.isArray(instances) && instances.some((i: any) => i?.instance?.instanceName === instance || i?.instanceName === instance);

    // 2) Create instance if missing
    if (!exists) {
      const body = {
        instanceName: instance,
        qrcode: true,
        integration: 'WHATSAPP-BAILEYS',
        webhook: {
          url: webhookUrl,
          byEvents: true,
          base64: false,
          headers: secret ? { authorization: `Bearer ${secret}` } : undefined,
          events: EVENTS,
        },
      } as any;

      const rCreate = await fetch(`${baseUrl}/instance/create`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(body),
      });
      results.createInstance = { ok: rCreate.ok, status: rCreate.status, body: await safeText(rCreate) };
    } else {
      results.createInstance = { skipped: true };
    }

    // 3) Set webhook (v2 global), fallback to v1
    const rWebhookV2 = await fetch(`${baseUrl}/v2/api/webhook/set`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ url: webhookUrl, events: EVENTS }),
    });
    results.setWebhookV2 = { ok: rWebhookV2.ok, status: rWebhookV2.status, body: await safeText(rWebhookV2) };

    if (!rWebhookV2.ok) {
      const rWebhookV1 = await fetch(`${baseUrl}/webhook/set`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ url: webhookUrl, events: EVENTS, enabled: true }),
      });
      results.setWebhookV1 = { ok: rWebhookV1.ok, status: rWebhookV1.status, body: await safeText(rWebhookV1) };
    }

    // 4) Check connection state
    const rConn = await fetch(`${baseUrl}/instance/connectionState/${instance}`, { headers: headers() });
    const conn = rConn.ok ? await rConn.json().catch(() => ({})) : {};
    results.connectionState = { ok: rConn.ok, status: rConn.status, body: conn };

    // 5) Retrieve webhook configuration
    const rGetV2 = await fetch(`${baseUrl}/v2/api/webhook/get`, { headers: headers() });
    if (rGetV2.ok) {
      results.webhook = { source: 'v2', ok: true, status: rGetV2.status, body: await rGetV2.json().catch(() => ({})) };
    } else {
      const rGetV1 = await fetch(`${baseUrl}/webhook/find/${instance}`, { headers: headers() });
      const body = rGetV1.ok ? await rGetV1.json().catch(() => ({})) : await safeText(rGetV1);
      results.webhook = { source: 'v1', ok: rGetV1.ok, status: rGetV1.status, body };
    }

    return res.status(200).json({ ok: true, instance, webhookUrl, results });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: e?.message || String(e), results });
  }
}

async function safeText(r: Response) {
  try {
    const t = await r.text();
    return t?.length ? t : null;
  } catch {
    return null;
  }
}


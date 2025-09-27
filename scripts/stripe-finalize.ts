// Script para criar/rotacionar o webhook do Stripe e imprimir o whsec

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : undefined;
}

async function main(): Promise<void> {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey) {
    console.error(
      'Faltando STRIPE_SECRET_KEY no ambiente. Ex.: STRIPE_SECRET_KEY=sk_live_... pnpm stripe:finalize',
    );
    process.exit(1);
  }

  const webhookUrl =
    getArg('url') || process.env.WEBHOOK_URL || 'https://pixme.optivoo.com/api/stripe/webhook';

  const defaultEvents = [
    'checkout.session.completed',
    'invoice.payment_succeeded',
    'customer.subscription.updated',
  ];
  const events = (process.env.WEBHOOK_EVENTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const enabledEvents = events.length > 0 ? events : defaultEvents;

  const API = 'https://api.stripe.com';

  const headers: Record<string, string> = {
    Authorization: `Bearer ${stripeSecretKey}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  const toForm = (entries: Array<[string, string]>): string =>
    entries
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

  async function stripeGet<T>(path: string, query?: Record<string, string>): Promise<T> {
    const q = query
      ? '?' + Object.entries(query).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
      : '';
    const res = await fetch(`${API}${path}${q}`, { method: 'GET', headers });
    if (!res.ok) throw new Error(`GET ${path} falhou: ${res.status}`);
    return (await res.json()) as T;
  }

  async function stripePost<T>(path: string, form: Array<[string, string]> = []): Promise<T> {
    const res = await fetch(`${API}${path}`, { method: 'POST', headers, body: toForm(form) });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`POST ${path} falhou: ${res.status} ${body}`);
    }
    return (await res.json()) as T;
  }

  try {
    // 1) Verifica se já existe endpoint com a mesma URL
    const existing = await stripeGet<{ data: Array<any> }>('/v1/webhook_endpoints', { limit: '100' });
    const found = existing.data.find((e) => e.url === webhookUrl);

    let endpoint: any;
    let secret: string | undefined;

    if (!found) {
      // 2) Cria novo endpoint (retorna o secret na criação)
      endpoint = await stripePost('/v1/webhook_endpoints', [
        ['url', webhookUrl],
        ...enabledEvents.map((ev) => ['enabled_events[]', ev] as [string, string]),
      ]);
      secret = endpoint.secret as string | undefined;
    } else {
      // 3) Garante os eventos requeridos
      const shouldUpdateEvents =
        JSON.stringify([...enabledEvents].sort()) !== JSON.stringify([...(found.enabled_events || [])].sort());
      if (shouldUpdateEvents) {
        await stripePost(`/v1/webhook_endpoints/${found.id}`, [
          ...enabledEvents.map((ev) => ['enabled_events[]', ev] as [string, string]),
        ]);
      }

      // 4) Tenta rotacionar o segredo para obter um whsec novo (se a API estiver disponível)
      try {
        const rotatedUnknown = await stripePost(`/v1/webhook_endpoints/${found.id}/rotate_secret`);
        const rotated = rotatedUnknown as any;
        endpoint = rotated;
        secret = (rotated && rotated.secret) as string | undefined;
      } catch {
        // Fallback: cria um endpoint novo e desabilita o antigo para evitar duplicidade
        const createdUnknown = await stripePost('/v1/webhook_endpoints', [
          ['url', webhookUrl],
          ...enabledEvents.map((ev) => ['enabled_events[]', ev] as [string, string]),
        ]);
        const created = createdUnknown as any;
        secret = (created && created.secret) as string | undefined;
        endpoint = created;
        try {
          await stripePost(`/v1/webhook_endpoints/${found.id}`, [['disabled', 'true']]);
        } catch {
          // Ignora falha ao desabilitar; ao menos temos um endpoint válido com segredo novo
        }
      }
    }

    const output = {
      ok: true,
      id: endpoint.id,
      url: endpoint.url,
      livemode: endpoint.livemode,
      enabled_events: endpoint.enabled_events,
      secret, // whsec_... (apenas disponível em criações/rotações)
    };
    // Saída simples em JSON (PT-BR + BRL já garantidos nos preços criados previamente)
    // Não imprime tokens sensíveis além do whsec necessário.
    console.log(JSON.stringify(output, null, 2));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ ok: false, error: message }));
    process.exit(1);
  }
}

main();



import { env } from '~/env';

interface Button { type: 'reply' | 'url'; id: string; text: string; url?: string }

export class EvolutionApiClient {
  private baseUrl: string;
  private apiKey: string;
  private instance: string;
  private versionPref: '1' | '2';

  constructor(opts?: { baseUrl?: string; apiKey?: string; instance?: string; preferredVersion?: '1' | '2' }) {
    this.baseUrl = opts?.baseUrl ?? env.EVOLUTION_API_URL ?? '';
    this.apiKey = opts?.apiKey ?? env.EVOLUTION_API_KEY ?? '';
    this.instance = opts?.instance ?? env.EVOLUTION_INSTANCE ?? '';
    const v = (process.env.EVOLUTION_API_VERSION || '1').toString();
    this.versionPref = (opts?.preferredVersion ?? (v === '2' ? '2' : '1')) as '1' | '2';
  }

  async checkConnection(): Promise<boolean> {
    try {
      const r = await fetch(`${this.baseUrl}/instance/connectionState/${this.instance}`, {
        headers: this.headers(),
      });
      if (!r.ok) {return false;}
      const data = await r.json().catch(() => ({} as any));
      return (data?.instance?.state ?? data?.state) === 'open';
    } catch {
      return false;
    }
  }

  async resolveNumbers(numbers: string[]): Promise<{ exists: boolean; number?: string; jid?: string }[]> {
    const r = await fetch(`${this.baseUrl}/chat/whatsappNumbers/${this.instance}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ numbers: numbers.map((n) => n.replace(/\D/g, '')) }),
    });
    if (!r.ok) {return numbers.map(() => ({ exists: false }));}
    return (await r.json()) as any[];
  }

  async sendText(toDigits: string, text: string): Promise<boolean> {
    const payloadV2 = { to: toDigits, text };
    const payloadV1 = { number: toDigits, text, options: { delay: 1200, presence: 'composing' } };
    const resp = await this.postJson(
      `${this.baseUrl}/v2/api/message-controller/send-text`,
      `${this.baseUrl}/message/sendText/${this.instance}`,
      payloadV2,
      payloadV1,
    );
    return resp.ok;
  }

  async sendMedia(toDigits: string, media: string, caption: string, type: 'image' | 'video' | 'document' = 'image'): Promise<boolean> {
    const payloadV2 = { to: toDigits, media, caption, type };
    const payloadV1 = { number: toDigits, mediatype: type, media, caption, options: { delay: 800, presence: 'composing' } };
    const resp = await this.postJson(
      `${this.baseUrl}/v2/api/message-controller/send-media`,
      `${this.baseUrl}/message/sendMedia/${this.instance}`,
      payloadV2,
      payloadV1,
    );
    return resp.ok;
  }

  async sendButtons(toDigits: string, text: string, buttons: Button[]): Promise<boolean> {
    const payloadV2 = { to: toDigits, buttonMessage: { text, buttons } } as any;
    const payloadV1 = {
      number: toDigits,
      title: 'PIXME',
      description: text,
      footer: 'PIXME - Coordenador de Pagamentos',
      delay: 1200,
      buttons: buttons.map((b) => ({
        title: b.text,
        displayText: b.text,
        id: b.id,
        type: b.type,
        url: b.url,
      })),
    };

    // Try v2 single-shot first if preferred
    if (this.versionPref === '2') {
      const r = await this.postJson(
        `${this.baseUrl}/v2/api/message-controller/send-button`,
        `${this.baseUrl}/message/sendButtons/${this.instance}`,
        payloadV2,
        payloadV1,
      );
      if (r.ok) {return true;}
      // v2 failed, continue with v1 splitting fallback below
    }

    // v1 fallback with split for mixed types
    const hasUrl = buttons.some((b) => b.type === 'url');
    const hasReply = buttons.some((b) => b.type === 'reply');
    if (hasUrl && hasReply) {
      const urlBtns = buttons.filter((b) => b.type === 'url');
      const replyBtns = buttons.filter((b) => b.type === 'reply');
      const urlPayloadV1 = { ...payloadV1, buttons: urlBtns.map((b) => ({ title: b.text, displayText: b.text, id: b.id, type: 'url', url: b.url })) };
      const replyPayloadV1 = { ...payloadV1, buttons: replyBtns.map((b) => ({ title: b.text, displayText: b.text, id: b.id, type: 'reply' })) };
      const u = await this.postJson(
        `${this.baseUrl}/v2/api/message-controller/send-button`,
        `${this.baseUrl}/message/sendButtons/${this.instance}`,
        { to: toDigits, buttonMessage: { text, buttons: urlBtns } },
        urlPayloadV1,
      );
      // best-effort URL buttons
      if (!u.ok) {
        // continue
      }
      const r = await this.postJson(
        `${this.baseUrl}/v2/api/message-controller/send-button`,
        `${this.baseUrl}/message/sendButtons/${this.instance}`,
        { to: toDigits, buttonMessage: { text, buttons: replyBtns } },
        replyPayloadV1,
      );
      return r.ok;
    }

    const r = await this.postJson(
      `${this.baseUrl}/v2/api/message-controller/send-button`,
      `${this.baseUrl}/message/sendButtons/${this.instance}`,
      payloadV2,
      payloadV1,
    );
    return r.ok;
  }

  async setWebhook(url: string, events: string[]): Promise<{ ok: boolean; supported: boolean }> {
    try {
      // Try v2
      const r2 = await fetch(`${this.baseUrl}/v2/api/webhook/set`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ url, events }),
      });
      if (r2.ok) {return { ok: true, supported: true };}
      // Try v1
      const r1 = await fetch(`${this.baseUrl}/webhook/set`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ url, events, enabled: true }),
      });
      if (r1.ok) {return { ok: true, supported: true };}
      return { ok: false, supported: !(r1.status === 404 && r2.status === 404) };
    } catch {
      return { ok: false, supported: false };
    }
  }

  private headers(): HeadersInit {
    return { apikey: this.apiKey, 'Content-Type': 'application/json' };
  }

  private async postJson(urlV2: string, urlV1: string, payloadV2: any, payloadV1: any): Promise<{ ok: boolean; errorText?: string }> {
    // prefer version
    if (this.versionPref === '2') {
      const r2 = await this.tryPost(urlV2, payloadV2);
      if (r2.ok) {return r2;}
      const r1 = await this.tryPost(urlV1, payloadV1);
      return r1.ok ? r1 : r1;
    }
    const r1 = await this.tryPost(urlV1, payloadV1);
    if (r1.ok) {return r1;}
    const r2 = await this.tryPost(urlV2, payloadV2);
    return r2.ok ? r2 : r1;
  }

  private async tryPost(url: string, payload: any): Promise<{ ok: boolean; errorText?: string }> {
    try {
      const r = await fetch(url, { method: 'POST', headers: this.headers(), body: JSON.stringify(payload) });
      if (r.ok) {return { ok: true };}
      return { ok: false, errorText: await r.text().catch(() => '') };
    } catch (e: any) {
      return { ok: false, errorText: String(e?.message || e) };
    }
  }
}

export const evolutionApiClient = new EvolutionApiClient();


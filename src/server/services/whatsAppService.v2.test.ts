/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

process.env.SKIP_ENV_VALIDATION = '1';

describe('whatsAppService v2 first, fallback to v1', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    // @ts-ignore
    global.fetch = undefined;
  });

  it('attempts v2 endpoint first, then falls back to v1 on non-ok', async () => {
    jest.resetModules();
    // Force enabled + v2 behavior via process.env so env module picks it up
    process.env.WHATSAPP_ENABLED = 'true';
    process.env.EVOLUTION_API_URL = 'https://evolutionapi.optivoo.com';
    process.env.EVOLUTION_API_KEY = 'TEST';
    process.env.EVOLUTION_INSTANCE = 'arthur';
    // Do not mutate process.env.NODE_ENV (read-only in TS types)
    process.env.EVOLUTION_API_VERSION = '2';

    const { whatsAppService } = await import('~/server/services/whatsAppService');
    const { db } = await import('~/server/db');
    jest.spyOn(whatsAppService as any, 'checkConnection').mockResolvedValue(true);
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);

    const fetchMock = (jest.fn() as unknown as any)
      // 1) number resolution -> ok response
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ exists: true, number: '5511999999999' }]) } as any)
      // 2) v2 send-text -> non-ok
      .mockResolvedValueOnce({ ok: false, text: async () => 'not found' } as any)
      // 3) v1 sendText -> ok
      .mockResolvedValueOnce({ ok: true, json: async () => ({ key: { id: 'm1' } }) } as any);
    // @ts-ignore
    global.fetch = fetchMock;

    const ok = await whatsAppService.sendMessage('5511999999999', 'Olá!');
    expect(ok).toBe(true);
    const calls = (fetchMock.mock.calls as unknown as any[][]);
    const urls = calls.map((c) => c[0] as string);
    // Should try v2 endpoint at some point
    expect(urls.some((u: string) => u.includes('/v2/'))).toBe(true);
    // And then fallback to v1 sendText
    expect(urls.some((u: string) => u.includes('/message/sendText/'))).toBe(true);
  });
});

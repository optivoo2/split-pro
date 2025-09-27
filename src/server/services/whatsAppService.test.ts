/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

// Make sure env schema doesn’t block imports
process.env.SKIP_ENV_VALIDATION = '1';

describe('whatsAppService gating and sends', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    // @ts-ignore
    global.fetch = undefined;
  });

  it('returns false and does not call fetch when disabled', async () => {
    jest.resetModules();
    // Force env module to declare disabled
    jest.unstable_mockModule('~/env', () => ({
      env: {
        WHATSAPP_ENABLED: false,
        EVOLUTION_API_URL: '',
        EVOLUTION_API_KEY: '',
        EVOLUTION_INSTANCE: 'arthur',
        NODE_ENV: 'test',
      },
    }));
    const { whatsAppService } = await import('~/server/services/whatsAppService');

    // @ts-ignore
    global.fetch = jest.fn();
    const ok = await whatsAppService.sendMessage('5511999999999', 'Hello');
    expect(ok).toBe(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  // Additional send-path tests can be added with module isolation if needed.
});

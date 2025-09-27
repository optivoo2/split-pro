/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

process.env.SKIP_ENV_VALIDATION = '1';

function mockReqRes(body: any) {
  const req: any = { method: 'POST', headers: {}, body };
  const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  return { req, res };
}

describe('Evolution webhook: non-message branches', () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('handles connection.update and upserts settings', async () => {
    const { db } = await import('~/server/db');
    const upsertSpy = jest.spyOn(db.whatsAppSettings, 'upsert').mockResolvedValue({} as any);
    const handler = (await import('./evolution')).default;

    const { req, res } = mockReqRes({ instance: 'arthur', event: 'connection.update', data: { state: 'open' } });
    await handler(req, res);
    expect(upsertSpy).toHaveBeenCalled();
  });

  it('handles messages.update and maps status', async () => {
    const { db } = await import('~/server/db');
    const updateSpy = jest.spyOn(db.whatsAppMessage, 'updateMany').mockResolvedValue({} as any);
    const handler = (await import('./evolution')).default;

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.update',
      data: { key: { id: 'm1' }, update: { status: 2 } },
    });
    await handler(req, res);
    expect(updateSpy).toHaveBeenCalledWith(expect.objectContaining({
      where: { messageId: 'm1' },
      data: expect.objectContaining({ status: expect.any(String) }),
    }));
  });

  it('handles qrcode.updated and stores QR', async () => {
    const { db } = await import('~/server/db');
    const upsertSpy = jest.spyOn(db.whatsAppSettings, 'upsert').mockResolvedValue({} as any);
    const handler = (await import('./evolution')).default;

    const { req, res } = mockReqRes({ instance: 'arthur', event: 'qrcode.updated', data: { qrcode: 'QR' } });
    await handler(req, res);
    expect(upsertSpy).toHaveBeenCalled();
  });
});


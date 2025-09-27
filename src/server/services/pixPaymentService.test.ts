/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

// Ensure env validation is skipped for tests importing env-aware modules
process.env.SKIP_ENV_VALIDATION = '1';

// Mock QRCode generation to be deterministic and fast
jest.mock('qrcode', () => ({
  __esModule: true,
  default: {
    toDataURL: jest.fn(async () => 'data:image/png;base64,TEST_QR'),
  },
}));

import { db } from '~/server/db';
import { pixPaymentService } from './pixPaymentService';

describe('pixPaymentService (non-custodial)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('createPixPayment generates static QR and stores pending payment', async () => {
    const createSpy = jest.spyOn(db.pixPayment, 'create').mockResolvedValue({ id: 'p1' } as any);

    const res = await pixPaymentService.createPixPayment({
      payerId: 1,
      receiverId: 2,
      receiverPixKey: 'admin@pix',
      amount: 12345,
      description: 'Teste',
    });

    expect(res!.success).toBe(true);
    expect(res!.isStatic).toBe(true);
    expect(res!.isNonCustodial).toBe(true);
    expect(res!.qrCode).toContain('data:image/png;base64');
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          payerId: 1,
          receiverId: 2,
          pixKey: 'admin@pix',
          status: 'PENDING',
        }),
      }),
    );
  });

  it('confirmPaymentManually marks status awaiting receiver confirmation for payer', async () => {
    jest.spyOn(db.pixPayment, 'findUnique').mockResolvedValue({
      id: 'p1',
      correlationId: 'C1',
      payerId: 42,
    } as any);
    const updateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const res = await pixPaymentService.confirmPaymentManually('C1', 42);
    expect(res.success).toBe(true);
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { correlationId: 'C1' },
        data: { status: 'AWAITING_RECEIVER_CONFIRMATION' },
      }),
    );
  });

  it('processWebhook ignores non-payment events', async () => {
    const result = await pixPaymentService.processWebhook({ type: 'other', action: 'noop' });
    expect(result.processed).toBe(false);
  });
});


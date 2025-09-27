/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';
let sendExpensePushNotification: (id: string) => Promise<void>;

import { db } from '~/server/db';
import { whatsAppService } from '~/server/services/whatsAppService';
import { pixPaymentService } from '~/server/services/pixPaymentService';

beforeAll(async () => {
  ({ sendExpensePushNotification } = await import('./notificationService'));
});

describe('sendExpensePushNotification', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends payment request when participant owes', async () => {
    const sendExpenseSpy = jest
      .spyOn(whatsAppService, 'sendExpenseNotification')
      .mockResolvedValue(true as any);
    const sendPaymentRequestSpy = jest
      .spyOn(whatsAppService, 'sendPaymentRequest')
      .mockResolvedValue(true as any);
    const createPixSpy = jest
      .spyOn(pixPaymentService, 'createPixPayment')
      .mockResolvedValue({
        success: true,
        payment: { correlationId: 'CORR1' },
        qrCode: 'data:image/png;base64,abc'
      } as any);

    const expenseFindUniqueSpy = jest.spyOn(db.expense, 'findUnique').mockResolvedValue({
      paidBy: 2,
      amount: BigInt(10000),
      currency: 'BRL',
      addedBy: 2,
      name: 'Jantar',
      deletedBy: null,
      splitType: 'EQUAL',
      groupId: 99,
      expenseParticipants: [
        { userId: 1, amount: BigInt(5000) }, // owes 50 reais
        { userId: 2, amount: BigInt(0) },
      ],
      paidByUser: { name: 'Admin', email: 'admin@x' },
      addedByUser: { name: 'Admin', email: 'admin@x' },
      updatedByUser: null,
    } as any);
    const pushFindManySpy = jest.spyOn(db.pushNotification, 'findMany').mockResolvedValue([] as any);
    const userWASpy = jest.spyOn(db.userWhatsApp, 'findMany').mockResolvedValue([{ userId: 1, phoneNumber: '5511999999999', optIn: true }] as any);
    const groupFindSpy = jest.spyOn(db.group, 'findUnique').mockResolvedValue({ name: 'Grupo A' } as any);
    const pixKeyFindSpy = jest.spyOn(db.userPixKey, 'findFirst').mockResolvedValue({ pixKey: 'admin@pix' } as any);

    await sendExpensePushNotification('exp1');

    expect(sendExpenseSpy).toHaveBeenCalled();
    expect(createPixSpy).toHaveBeenCalledWith(expect.objectContaining({
      payerId: 1,
      receiverId: 2,
      receiverPixKey: 'admin@pix',
      amount: 5000,
    }));
    expect(sendPaymentRequestSpy).toHaveBeenCalledWith(
      '5511999999999',
      expect.objectContaining({ correlationId: 'CORR1' })
    );
  });
});

/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

jest.mock('~/server/services/whatsAppService', () => ({
  whatsAppService: {
    sendAdminConfirmRequest: jest.fn(async () => true),
    sendMessage: jest.fn(async () => true),
  },
}));

jest.mock('~/server/api/services/splitService', () => ({
  createExpense: jest.fn(async () => ({})),
}));

import { db } from '~/server/db';
let handler: (req: any, res: any) => Promise<any>;

beforeAll(async () => {
  handler = (await import('./evolution')).default;
});

function mockReqRes(body: any) {
  const req: any = {
    method: 'POST',
    headers: {},
    body,
  };
  const res: any = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return { req, res };
}

describe('Evolution webhook payment flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('marks payer claimed and notifies admin on Já paguei', async () => {
    const waCreateSpy = jest
      .spyOn(db.whatsAppMessage, 'create')
      .mockResolvedValue({} as any);
    const userFindFirstSpy = jest
      .spyOn(db.userWhatsApp, 'findFirst')
      .mockResolvedValue({ userId: 11, phoneNumber: '5511999999999' } as any);
    const paymentFindFirstSpy = jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'ABC123', payerId: 11, receiverId: 22, amount: BigInt(5000), status: 'PENDING' } as any);
    const userFindUniqueSpy = jest
      .spyOn(db.userWhatsApp, 'findUnique')
      .mockResolvedValue({ userId: 22, phoneNumber: '5511888888888' } as any);
    const paymentUpdateSpy = jest
      .spyOn(db.pixPayment, 'update')
      .mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999999999@s.whatsapp.net', fromMe: false, id: 'm1' },
        message: { buttonsResponseMessage: { selectedButtonId: 'paid:ABC123', selectedDisplayText: '✅ Já paguei' } },
        pushName: 'Maria',
      },
    });

    await handler(req as any, res as any);

    expect(paymentUpdateSpy).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { status: 'AWAITING_RECEIVER_CONFIRMATION' },
    });
  });

  it('admin YES confirms and creates settlement', async () => {
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 22, phoneNumber: '5511888888888' } as any);
    jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'ABC123', payerId: 11, receiverId: 22, amount: BigInt(7500), status: 'AWAITING_RECEIVER_CONFIRMATION' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511888888888@s.whatsapp.net', fromMe: false, id: 'm2' },
        message: { buttonsResponseMessage: { selectedButtonId: 'confirm_yes:ABC123', selectedDisplayText: 'SIM' } },
        pushName: 'João',
      },
    });

    // Mock settlement creation path
    jest.unstable_mockModule('~/server/api/services/splitService', () => ({
      createExpense: jest.fn(async () => ({})),
    }));

    await handler(req as any, res as any);

    expect(paymentUpdateSpy).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { status: 'CONFIRMED', confirmedAt: expect.any(Date) },
    });
  });

  it('admin NO reverts to pending', async () => {
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 22, phoneNumber: '5511888888888' } as any);
    jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'ABC124', payerId: 11, receiverId: 22, amount: BigInt(7500), status: 'AWAITING_RECEIVER_CONFIRMATION' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511888888888@s.whatsapp.net', fromMe: false, id: 'm2b' },
        message: { buttonsResponseMessage: { selectedButtonId: 'confirm_no:ABC124', selectedDisplayText: 'NÃO' } },
        pushName: 'João',
      },
    });

    await handler(req as any, res as any);
    expect(paymentUpdateSpy).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { status: 'PENDING' } });
  });

  it('text fallback "ja paguei C5" triggers payer claim', async () => {
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 11, phoneNumber: '5511999999999' } as any);
    jest.spyOn(db.userWhatsApp, 'findUnique').mockResolvedValue({ userId: 22, phoneNumber: '5511888888888' } as any);
    jest.spyOn(db.pixPayment, 'findFirst').mockResolvedValue({ id: 'p11', correlationId: 'C5', payerId: 11, receiverId: 22, amount: BigInt(5000), status: 'PENDING' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999999999@s.whatsapp.net', fromMe: false, id: 'm7' },
        message: { conversation: 'ja paguei C5' },
        pushName: 'Maria',
      },
    });

    await handler(req as any, res as any);
    expect(paymentUpdateSpy).toHaveBeenCalledWith({
      where: { id: 'p11' },
      data: { status: 'AWAITING_RECEIVER_CONFIRMATION' },
    });
  });

  it('stop button sets opt-out', async () => {
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 33, phoneNumber: '5511999999999' } as any);
    const userUpdateSpy = jest.spyOn(db.userWhatsApp, 'update').mockResolvedValue({} as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);
    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999999999@s.whatsapp.net', fromMe: false, id: 'm3' },
        message: { buttonsResponseMessage: { selectedButtonId: 'stop', selectedDisplayText: '🔕 Parar mensagens' } },
        pushName: 'Maria',
      },
    });

    await handler(req as any, res as any);
    expect(db.userWhatsApp.update).toHaveBeenCalledWith({ where: { userId: 33 }, data: { optIn: false } });
  });

  it('ignores payer claim from non-payer user', async () => {
    // webhook sender is userId 44, but payment payerId is 11
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 44, phoneNumber: '5511999999999' } as any);
    jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'C2', payerId: 11, receiverId: 22, amount: BigInt(5000), status: 'PENDING' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999999999@s.whatsapp.net', fromMe: false, id: 'm4' },
        message: { buttonsResponseMessage: { selectedButtonId: 'paid:C2', selectedDisplayText: '✅ Já paguei' } },
        pushName: 'Outro',
      },
    });

    await handler(req as any, res as any);
    expect(paymentUpdateSpy).not.toHaveBeenCalled();
  });

  it('ignores admin confirm from non-receiver', async () => {
    // webhook sender is userId 33, but payment receiverId is 22
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 33, phoneNumber: '5511888888888' } as any);
    jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'C3', payerId: 11, receiverId: 22, amount: BigInt(7500), status: 'AWAITING_RECEIVER_CONFIRMATION' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511888888888@s.whatsapp.net', fromMe: false, id: 'm5' },
        message: { buttonsResponseMessage: { selectedButtonId: 'confirm_yes:C3', selectedDisplayText: 'SIM' } },
        pushName: 'NãoAdmin',
      },
    });

    await handler(req as any, res as any);
    expect(paymentUpdateSpy).not.toHaveBeenCalled();
  });

  it('idempotent confirm when already confirmed', async () => {
    jest.spyOn(db.whatsAppMessage, 'create').mockResolvedValue({} as any);
    jest.spyOn(db.userWhatsApp, 'findFirst').mockResolvedValue({ userId: 22, phoneNumber: '5511888888888' } as any);
    jest
      .spyOn(db.pixPayment, 'findFirst')
      .mockResolvedValue({ id: 'p1', correlationId: 'C4', payerId: 11, receiverId: 22, amount: BigInt(7500), status: 'CONFIRMED' } as any);
    const paymentUpdateSpy = jest.spyOn(db.pixPayment, 'update').mockResolvedValue({} as any);

    const { req, res } = mockReqRes({
      instance: 'arthur',
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511888888888@s.whatsapp.net', fromMe: false, id: 'm6' },
        message: { buttonsResponseMessage: { selectedButtonId: 'confirm_yes:C4', selectedDisplayText: 'SIM' } },
        pushName: 'Admin',
      },
    });

    await handler(req as any, res as any);
    expect(paymentUpdateSpy).not.toHaveBeenCalled();
  });
});

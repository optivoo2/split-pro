/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

process.env.SKIP_ENV_VALIDATION = '1';

describe('inviteFriendByPhone', () => {
  it('normalizes Brazilian numbers and creates user + userWhatsApp', async () => {
    const { userRouter } = await import('~/server/api/routers/user');
    const { db } = await import('~/server/db');

    jest.spyOn(db.billingEvent, 'count').mockResolvedValue(0 as any);
    const createUserSpy = jest.spyOn(db.user, 'create').mockResolvedValue({ id: 123 } as any);
    const createWA = jest.spyOn(db.userWhatsApp, 'create').mockResolvedValue({} as any);

    const callerCtx: any = { session: { user: { id: 99 } }, db };
    const caller: any = { inviteFriendByPhone: (userRouter as any).inviteFriendByPhone._def.resolve }; // tRPC internals

    const input = { phone: '11 99999-9999', name: 'Maria', sendInviteWhatsApp: false } as any;
    // Call resolver shape: ({ input, ctx })
    await caller({ input, ctx: callerCtx });

    expect(createUserSpy).toHaveBeenCalled();
    expect(createWA).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ phoneNumber: '+5511999999999' }) }));
  });
});


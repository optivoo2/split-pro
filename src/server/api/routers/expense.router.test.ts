/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

// Avoid env validation
process.env.SKIP_ENV_VALIDATION = '1';

describe.skip('expense router validations', () => {
  const ctx = {
    session: { user: { id: 1 } },
    db: {} as any,
  } as any;

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('rejects non-BRL currency in addOrEditExpense', async () => {
    jest.resetModules();
    // superjson is ESM; provide a minimal mock transformer for tRPC init
    jest.unstable_mockModule('superjson', () => ({ __esModule: true, default: { serialize: (v: any) => v, deserialize: (v: any) => v } }));
    const { expenseRouter } = await import('~/server/api/routers/expense');
    const ex = (expenseRouter as any).expense;

    await expect(
      ex.addOrEditExpense({
        name: 'Test',
        amount: 1000n,
        splitType: 'EQUAL' as any,
        currency: 'USD',
        participants: [{ userId: 1, amount: 0n }, { userId: 2, amount: 1000n }],
        paidBy: 1,
        expenseDate: new Date(),
        category: 'food',
      })
    ).rejects.toMatchObject({ data: { code: 'BAD_REQUEST' } });
  });

  it('rejects archived group in addOrEditExpense', async () => {
    jest.resetModules();
    jest.unstable_mockModule('superjson', () => ({ __esModule: true, default: { serialize: (v: any) => v, deserialize: (v: any) => v } }));
    const { expenseRouter } = await import('~/server/api/routers/expense');
    const { db } = await import('~/server/db');
    jest.spyOn(db.group, 'findUnique').mockResolvedValue({ archivedAt: new Date() } as any);

    const ex = (expenseRouter as any).expense;
    await expect(
      ex.addOrEditExpense({
        name: 'Test',
        amount: 1000n,
        splitType: 'EQUAL' as any,
        currency: 'BRL',
        participants: [{ userId: 1, amount: 0n }, { userId: 2, amount: 1000n }],
        paidBy: 1,
        expenseDate: new Date(),
        category: 'food',
        groupId: 10,
      })
    ).rejects.toMatchObject({ data: { code: 'BAD_REQUEST' } });
  });
});

import { addDays, addMonths, nextDay, set } from 'date-fns';
import { db } from '~/server/db';
import { SplitType } from '@prisma/client';

function computeEqualShares(userIds: number[], total: bigint) {
  const n = userIds.length;
  if (n === 0) return [] as { userId: number; amount: bigint }[];
  const base = total / BigInt(n);
  const remainder = total % BigInt(n);
  return userIds.map((uid, idx) => ({ userId: uid, amount: base + (idx < Number(remainder) ? 1n : 0n) }));
}

function nextWeekly(from: Date, dayOfWeek?: number) {
  if (typeof dayOfWeek === 'number') {
    const dow = Math.max(0, Math.min(6, dayOfWeek));
    return nextDay(from, dow as any);
  }
  return addDays(from, 7);
}

function nextMonthly(from: Date, dayOfMonth?: number) {
  const dom = Math.max(1, Math.min(28, dayOfMonth ?? from.getDate()));
  const next = addMonths(from, 1);
  return set(next, { date: dom, hours: 9, minutes: 0, seconds: 0, milliseconds: 0 });
}

async function run() {
  const now = new Date();
  const due = await db.recurringExpense.findMany({
    where: { isActive: true, nextRun: { lte: now } },
  });

  for (const r of due) {
    try {
      // Use stored snapshot of participants if available; else equal across current members
      let participants: Array<{ userId: number; amount: bigint }> = [];
      try {
        const parsed = (r as any).participants as any;
        if (Array.isArray(parsed) && parsed.length > 0) {
          participants = parsed.map((p) => ({ userId: Number(p.userId), amount: BigInt(p.amount) }));
        }
      } catch {}
      if (participants.length === 0) {
        const groupUsers = await db.groupUser.findMany({ where: { groupId: r.groupId ?? 0 }, select: { userId: true } });
        const userIds = groupUsers.map((g) => g.userId);
        participants = computeEqualShares(userIds, r.amount);
      }

      const { createExpense } = await import('~/server/api/services/splitService');
      await createExpense(
        {
          groupId: r.groupId ?? null,
          paidBy: r.paidBy,
          name: r.name,
          category: r.category as any,
          amount: r.amount,
          splitType: (r as any).splitType ?? SplitType.EQUAL,
          currency: r.currency,
          participants,
          expenseDate: new Date(),
        },
        r.userId,
      );

      const next = r.frequency === 'WEEKLY' ? nextWeekly(now, r.dayOfWeek ?? undefined) : nextMonthly(now, r.dayOfMonth ?? undefined);
      await db.recurringExpense.update({ where: { id: r.id }, data: { nextRun: next } });
    } catch (e) {
      console.error('[Recurring] Failed for', r.id, e);
    }
  }

  console.log(`[Recurring] Processed ${due.length} recurrences`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

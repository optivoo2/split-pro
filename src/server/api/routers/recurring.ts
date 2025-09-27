import { z } from 'zod';
import { SplitType } from '@prisma/client';
import { addDays, addMonths, nextDay, set } from 'date-fns';

import { createTRPCRouter, groupProcedure, protectedProcedure } from '~/server/api/trpc';
import { db } from '~/server/db';
import { toSafeBigInt } from '~/utils/numbers';

function computeEqualShares(userIds: number[], total: bigint) {
  const n = userIds.length;
  if (n === 0) {return [] as { userId: number; amount: bigint }[];}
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

export const recurringRouter = createTRPCRouter({
  listByGroup: groupProcedure.query(async ({ input, ctx }) => {
    return db.recurringExpense.findMany({ where: { groupId: input.groupId }, orderBy: { createdAt: 'desc' } });
  }),

  create: groupProcedure
    .input(
      z.object({
        name: z.string().min(1),
        amount: z.string().min(1),
        frequency: z.enum(['WEEKLY', 'MONTHLY']),
        dayOfMonth: z.number().optional(),
        dayOfWeek: z.number().optional(),
        category: z.string().optional(),
        currency: z.string().default('BRL'),
        participantsUserIds: z.array(z.number()).optional(),
        paidBy: z.number().optional(),
        splitType: z.enum(['EQUAL', 'EXACT', 'PERCENTAGE']).default('EQUAL'),
        participantsOverride: z
          .array(z.object({ userId: z.number(), amount: z.string() }))
          .optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const group = await db.group.findUnique({ where: { id: input.groupId }, select: { userId: true } });
      if (!group || group.userId !== ctx.session.user.id) {
        throw new Error('Apenas o administrador do grupo pode criar recorrências');
      }
      const groupUsers = await db.groupUser.findMany({ where: { groupId: input.groupId }, select: { userId: true } });
      if (groupUsers.length === 0) {
        throw new Error('Grupo sem membros');
      }
      const allUserIds = groupUsers.map((g) => g.userId);
      const selectedUserIds = (input.participantsUserIds && input.participantsUserIds.length > 0)
        ? input.participantsUserIds.filter((id) => allUserIds.includes(id))
        : allUserIds;
      const amount = toSafeBigInt(input.amount);
      let participants = computeEqualShares(selectedUserIds, amount);
      if (input.splitType !== 'EQUAL' && input.participantsOverride && input.participantsOverride.length > 0) {
        const allowed = new Set(selectedUserIds);
        const parsed = input.participantsOverride
          .filter((p) => allowed.has(p.userId))
          .map((p) => ({ userId: p.userId, amount: toSafeBigInt(p.amount) }));
        const sum = parsed.reduce((acc, p) => acc + p.amount, 0n);
        if (sum !== amount) {
          throw new Error('A soma dos valores não corresponde ao total');
        }
        participants = parsed;
      }
      const now = new Date();
      const nextRun = input.frequency === 'WEEKLY' ? nextWeekly(now, input.dayOfWeek) : nextMonthly(now, input.dayOfMonth);

      const rec = await db.recurringExpense.create({
        data: {
          userId: ctx.session.user.id,
          groupId: input.groupId,
          name: input.name,
          amount,
          currency: input.currency,
          splitType: input.splitType as any,
          paidBy: input.paidBy && allUserIds.includes(input.paidBy) ? input.paidBy : ctx.session.user.id,
          category: input.category ?? 'other',
          participants: participants as any,
          frequency: input.frequency,
          dayOfMonth: input.dayOfMonth,
          dayOfWeek: input.dayOfWeek,
          nextRun,
        },
      });
      return rec;
    }),

  toggleActive: protectedProcedure
    .input(z.object({ id: z.string(), isActive: z.boolean() }))
    .mutation(async ({ input }) => {
      await db.recurringExpense.update({ where: { id: input.id }, data: { isActive: input.isActive } });
    }),

  remove: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    await db.recurringExpense.delete({ where: { id: input.id } });
  }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1),
        amount: z.string().min(1),
        frequency: z.enum(['WEEKLY', 'MONTHLY']),
        dayOfMonth: z.number().optional(),
        dayOfWeek: z.number().optional(),
        category: z.string().optional(),
        currency: z.string().default('BRL'),
        participantsUserIds: z.array(z.number()).optional(),
        paidBy: z.number().optional(),
        splitType: z.enum(['EQUAL', 'EXACT', 'PERCENTAGE']).default('EQUAL'),
        participantsOverride: z.array(z.object({ userId: z.number(), amount: z.string() })).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const rec = await db.recurringExpense.findUnique({ where: { id: input.id } });
      if (!rec) {throw new Error('Recorrência não encontrada');}
      const group = await db.group.findUnique({ where: { id: rec.groupId ?? 0 }, select: { userId: true, id: true } });
      if (!group || group.userId !== ctx.session.user.id) {
        throw new Error('Apenas o administrador do grupo pode editar recorrências');
      }

      const groupUsers = await db.groupUser.findMany({ where: { groupId: group.id }, select: { userId: true } });
      const allUserIds = groupUsers.map((g) => g.userId);

      const amount = toSafeBigInt(input.amount);
      const selectedUserIds = (input.participantsUserIds && input.participantsUserIds.length > 0)
        ? input.participantsUserIds.filter((id) => allUserIds.includes(id))
        : allUserIds;

      let participants = computeEqualShares(selectedUserIds, amount);
      if (input.splitType !== 'EQUAL' && input.participantsOverride && input.participantsOverride.length > 0) {
        const allowed = new Set(selectedUserIds);
        const parsed = input.participantsOverride
          .filter((p) => allowed.has(p.userId))
          .map((p) => ({ userId: p.userId, amount: toSafeBigInt(p.amount) }));
        const sum = parsed.reduce((acc, p) => acc + p.amount, 0n);
        if (sum !== amount) {throw new Error('A soma dos valores não corresponde ao total');}
        participants = parsed;
      }

      const now = new Date();
      const nextRun = input.frequency === 'WEEKLY' ? nextWeekly(now, input.dayOfWeek) : nextMonthly(now, input.dayOfMonth);

      await db.recurringExpense.update({
        where: { id: input.id },
        data: {
          name: input.name,
          amount,
          currency: input.currency,
          splitType: input.splitType as any,
          paidBy: input.paidBy && allUserIds.includes(input.paidBy) ? input.paidBy : ctx.session.user.id,
          category: input.category ?? 'other',
          participants: participants as any,
          frequency: input.frequency as any,
          dayOfMonth: input.dayOfMonth,
          dayOfWeek: input.dayOfWeek,
          nextRun,
        },
      });
    }),
});

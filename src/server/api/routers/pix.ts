import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { pixPaymentService } from '~/server/services/pixPaymentService';
import { TRPCError } from '@trpc/server';

export const pixRouter = createTRPCRouter({
  /**
   * Adiciona uma chave PIX para o usuário
   */
  addPixKey: protectedProcedure
    .input(z.object({
      pixKey: z.string().min(1),
      pixKeyType: z.enum(['CPF', 'EMAIL', 'PHONE', 'RANDOM'])
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Verifica se a chave já existe
      const existing = await ctx.db.userPixKey.findFirst({
        where: {
          userId,
          pixKey: input.pixKey
        }
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Esta chave PIX já está cadastrada'
        });
      }

      // Adiciona a nova chave
      const pixKey = await ctx.db.userPixKey.create({
        data: {
          userId,
          pixKey: input.pixKey,
          pixKeyType: input.pixKeyType
        }
      });

      return {
        success: true,
        pixKey,
        message: 'Chave PIX adicionada com sucesso'
      };
    }),

  /**
   * Lista as chaves PIX do usuário
   */
  getUserPixKeys: protectedProcedure
    .query(async ({ ctx }) => {
      const userId = ctx.session.user.id;

      const pixKeys = await ctx.db.userPixKey.findMany({
        where: {
          userId,
          isActive: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return pixKeys;
    }),

  /**
   * Remove uma chave PIX
   */
  removePixKey: protectedProcedure
    .input(z.object({
      pixKeyId: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Verifica se a chave pertence ao usuário
      const pixKey = await ctx.db.userPixKey.findFirst({
        where: {
          id: input.pixKeyId,
          userId
        }
      });

      if (!pixKey) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Chave PIX não encontrada'
        });
      }

      // Marca como inativa (soft delete)
      await ctx.db.userPixKey.update({
        where: { id: input.pixKeyId },
        data: { isActive: false }
      });

      return {
        success: true,
        message: 'Chave PIX removida'
      };
    }),

  /**
   * Cria um pagamento PIX
   * IMPORTANTE: O dinheiro vai DIRETO para o recebedor
   */
  createPayment: protectedProcedure
    .input(z.object({
      receiverId: z.number(),
      amount: z.bigint().positive(),
      description: z.string().optional(),
      groupId: z.number().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const payerId = ctx.session.user.id;

      // Busca a chave PIX do recebedor
      const receiverPixKey = await ctx.db.userPixKey.findFirst({
        where: {
          userId: input.receiverId,
          isActive: true
        }
      });

      if (!receiverPixKey) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'O recebedor não tem uma chave PIX cadastrada'
        });
      }

      // Cria o pagamento
      const result = await pixPaymentService.createPixPayment({
        payerId,
        receiverId: input.receiverId,
        receiverPixKey: receiverPixKey.pixKey,
        amount: Number(input.amount),
        description: input.description,
        groupId: input.groupId
      });

      return result;
    }),

  /**
   * Confirma um pagamento manualmente
   */
  confirmPayment: protectedProcedure
    .input(z.object({
      correlationId: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      const result = await pixPaymentService.confirmPaymentManually(
        input.correlationId,
        userId
      );

      return result;
    }),

  /**
   * Lista pagamentos PIX pendentes do usuário
   */
  getPendingPayments: protectedProcedure
    .query(async ({ ctx }) => {
      const userId = ctx.session.user.id;

      const payments = await ctx.db.pixPayment.findMany({
        where: {
          OR: [
            { payerId: userId },
            { receiverId: userId }
          ],
          status: {
            in: ['PENDING', 'AWAITING_RECEIVER_CONFIRMATION']
          }
        },
        include: {
          payer: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return payments;
    }),

  /**
   * Confirma recebimento de um pagamento (para o recebedor)
   */
  confirmReceipt: protectedProcedure
    .input(z.object({
      pixPaymentId: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Verifica se o pagamento existe e é para este usuário
      const payment = await ctx.db.pixPayment.findFirst({
        where: {
          id: input.pixPaymentId,
          receiverId: userId,
          status: 'AWAITING_RECEIVER_CONFIRMATION'
        }
      });

      if (!payment) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Pagamento não encontrado ou já confirmado'
        });
      }

      // Atualiza status para confirmado
      await ctx.db.pixPayment.update({
        where: { id: input.pixPaymentId },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date()
        }
      });

      // Cria expense de settlement
      const { createExpense } = await import('~/server/api/services/splitService');
      
      await createExpense(
        {
          name: `PIX - Acerto confirmado`,
          amount: payment.amount,
          splitType: 'SETTLEMENT' as any,
          currency: 'BRL',
          participants: [
            { userId: payment.payerId, amount: -payment.amount },
            { userId: payment.receiverId, amount: payment.amount }
          ],
          paidBy: payment.receiverId,
          category: 'payment',
          groupId: null,
          expenseDate: new Date()
        },
        payment.payerId
      );

      return {
        success: true,
        message: 'Recebimento confirmado e saldos atualizados'
      };
    })
});

import { SplitType } from '@prisma/client';

import { db } from '~/server/db';
import { pushNotification } from '~/server/notification';
import { toUIString } from '~/utils/numbers';
import { whatsAppService } from '~/server/services/whatsAppService';

export async function sendExpensePushNotification(expenseId: string) {
  const expense = await db.expense.findUnique({
    where: {
      id: expenseId,
    },
    select: {
      paidBy: true,
      amount: true,
      currency: true,
      addedBy: true,
      name: true,
      deletedBy: true,
      splitType: true,
      groupId: true,
      deletedByUser: {
        select: {
          name: true,
          email: true,
        },
      },
      expenseParticipants: {
        select: {
          userId: true,
          amount: true,
        },
      },
      paidByUser: {
        select: {
          name: true,
          email: true,
        },
      },
      addedByUser: {
        select: {
          name: true,
          email: true,
        },
      },
      updatedByUser: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!expense) {
    return;
  }

  const participants = expense.deletedBy
    ? expense.expenseParticipants.filter(
        ({ userId, amount }) => userId !== expense.deletedBy && 0n !== amount,
      )
    : expense.expenseParticipants.filter(
        ({ userId, amount }) => userId !== expense.addedBy && 0n !== amount,
      );

  const subscriptions = await db.pushNotification.findMany({
    where: {
      userId: {
        in: participants.map((p) => p.userId),
      },
    },
  });

  const pushData = {
    ...(expense.deletedBy
      ? {
          title: `${expense.deletedByUser?.name ?? expense.deletedByUser?.email}`,
          message: `Deleted ${expense.name}`,
        }
      : expense.updatedByUser
        ? {
            title: `${expense.updatedByUser.name ?? expense.updatedByUser.email}`,
            message: `Updated ${expense.name} ${expense.currency} ${toUIString(expense.amount)}`,
          }
        : expense.splitType === SplitType.SETTLEMENT
          ? {
              title: `${expense.addedByUser.name ?? expense.addedByUser.email}`,
              message: `${expense.paidByUser.name ?? expense.paidByUser.email} settled up ${expense.currency} ${toUIString(expense.amount)}`,
            }
          : {
              title: `${expense.addedByUser.name ?? expense.addedByUser.email}`,
              message: `${expense.paidByUser.name ?? expense.paidByUser.email} paid  ${expense.currency} ${toUIString(expense.amount)} for ${expense.name}`,
            }),
    data: {
      url: `/expenses/${expenseId}`,
    },
  };

  // Get users with WhatsApp enabled
  const usersWithWhatsApp = await db.userWhatsApp.findMany({
    where: {
      userId: { in: participants.map(p => p.userId) },
      optIn: true,
    },
  });

  // Get group information if it's a group expense
  const group = expense.groupId ? await db.group.findUnique({
    where: { id: expense.groupId },
    select: { name: true },
  }) : null;

  // Send notifications in parallel
  const notifications = await Promise.all([
    // Existing push notifications
    ...subscriptions.map((s) => pushNotification(s.subscription, pushData)),
    
    // WhatsApp notifications
    ...usersWithWhatsApp.map(async (userWA) => {
      const participant = participants.find(p => p.userId === userWA.userId);
      if (!participant) {return;}

      try {
        // Send expense info
        await whatsAppService.sendExpenseNotification(userWA.phoneNumber, {
          addedBy: expense.addedByUser.name ?? expense.addedByUser.email ?? 'Alguém',
          expenseName: expense.name,
          totalAmount: toUIString(expense.amount),
          userShare: toUIString(participant.amount),
          groupName: group?.name ?? 'Despesa Individual',
          expenseId,
        });

        // If the user owes money, optionally send a Pix payment request with QR
        if (participant.amount > 0n) {
          // Find receiver Pix key (admin is paidBy)
          const receiverPix = await db.userPixKey.findFirst({
            where: { userId: expense.paidBy, isActive: true },
          });
          if (!receiverPix) {return;}

          // Create Pix payment (non-custodial; QR can be static fallback)
          const { pixPaymentService } = await import('~/server/services/pixPaymentService');
          const result = await pixPaymentService.createPixPayment({
            payerId: participant.userId,
            receiverId: expense.paidBy,
            receiverPixKey: receiverPix.pixKey,
            amount: Number(participant.amount),
            description: `Pagamento para ${expense.paidByUser?.name ?? 'admin'}`,
            groupId: expense.groupId ?? undefined,
          });

          const amountBRL = toUIString(participant.amount);
          await whatsAppService.sendPaymentRequest(userWA.phoneNumber, {
            amount: amountBRL,
            qrCodeBase64: result?.qrCode ?? undefined,
            pixKey: receiverPix.pixKey,
            // paymentLink removido com Mercado Pago; manter indefinido
            correlationId: result?.payment.correlationId ?? 'unknown',
          });
        }
      } catch (error) {
        console.error('[Notification] WhatsApp send failed:', error);
      }
    }),
  ]);
}

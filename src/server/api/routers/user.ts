import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { env } from '~/env';
import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { db } from '~/server/db';
import { sendFeedbackEmail, sendInviteEmail } from '~/server/mailer';
import { LimitsService } from '~/server/services/limitsService';
import { SplitwiseGroupSchema, SplitwiseUserSchema } from '~/types';

// import { sendExpensePushNotification } from '../services/notificationService';
import {
  getCompleteFriendsDetails,
  getCompleteGroupDetails,
  importGroupFromSplitwise,
  importUserBalanceFromSplitWise,
} from '../services/splitService';

export const userRouter = createTRPCRouter({
  me: protectedProcedure.query(({ ctx }) => ctx.session.user),

  needsOnboarding: protectedProcedure.query(async ({ ctx }) => {
    const user = await db.user.findUnique({
      where: { id: ctx.session.user.id },
      select: { id: true },
    });

    // Read via raw to avoid type mismatch until prisma generate runs
    const record = (await db.user.findUnique({ where: { id: ctx.session.user.id } })) as unknown as {
      onboardingCompleted?: boolean;
    } | null;
    const completed = record?.onboardingCompleted === true;
    return !completed;
  }),

  getOnboardingMessage: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const record = await db.user.findUnique({
      where: { id: userId },
      include: {
        userPixKeys: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const answers = (record as unknown as { onboardingAnswers?: { explanationMessage?: string } })
      ?.onboardingAnswers;
    const base = (answers?.explanationMessage ?? '').trim();
    const pixKey = record?.userPixKeys?.[0]?.pixKey;
    const pixKeyType = record?.userPixKeys?.[0]?.pixKeyType;

    const defaultMsg =
      'Vamos usar o PIXME para dividir as despesas em real (R$). Você paga via Pix direto pra mim e o app calcula as divisões automaticamente. Sem custos e sem intermediação.';

    const withPix = pixKey && pixKeyType !== 'RANDOM' ? `\n\nMinha chave Pix: ${pixKey}` : '';

    return (base || defaultMsg) + withPix;
  }),

  getFriends: protectedProcedure.query(async ({ ctx }) => {
    const balanceWithFriends = await db.balance.findMany({
      where: {
        userId: ctx.session.user.id,
      },
      select: {
        friendId: true,
      },
      distinct: ['friendId'],
    });

    const friendsIds = balanceWithFriends.map((friend) => friend.friendId);

    const friends = await db.user.findMany({
      where: {
        id: {
          in: friendsIds,
        },
      },
    });

    return friends;
  }),

  searchContacts: protectedProcedure
    .input(z.object({ q: z.string().optional(), excludeGroupId: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      const me = ctx.session.user.id;

      // Groups where current user is a member
      const myGroups = await db.groupUser.findMany({ where: { userId: me }, select: { groupId: true } });
      const myGroupIds = myGroups.map((g) => g.groupId);

      // Co-members across user's groups
      const coMembers = await db.groupUser.findMany({
        where: { groupId: { in: myGroupIds } },
        include: { user: true },
      });

      // Friends by balances
      const balanceWithFriends = await db.balance.findMany({
        where: { userId: me },
        select: { friendId: true },
        distinct: ['friendId'],
      });
      const friendsIds = balanceWithFriends.map((f) => f.friendId);
      const friends = await db.user.findMany({ where: { id: { in: friendsIds } } });

      // Merge unique by id, exclude self
      const map = new Map<number, any>();
      for (const gm of coMembers) {
        if (gm.userId !== me) {map.set(gm.userId, gm.user);}
      }
      for (const f of friends) {
        if (f.id !== me) {map.set(f.id, f);}
      }

      let users = Array.from(map.values());

      // Exclude members already in excludeGroupId
      if (input.excludeGroupId) {
        const existing = await db.groupUser.findMany({
          where: { groupId: input.excludeGroupId },
          select: { userId: true },
        });
        const existingSet = new Set(existing.map((e) => e.userId));
        users = users.filter((u) => !existingSet.has(u.id));
      }

      // If query provided, filter by name/email/phone fragments
      const q = (input.q ?? '').trim().toLowerCase();
      if (q) {
        const digits = q.replace(/\D/g, '');
        // Load WA phones for candidates only when needed
        const wa = await db.userWhatsApp.findMany({ where: { userId: { in: users.map((u) => u.id) } } });
        const waMap = new Map<number, string>();
        for (const w of wa) {waMap.set((w as any).userId, (w as any).phoneNumber);}

        users = users.filter((u) => {
          const name = (u.name ?? '').toLowerCase();
          const email = (u.email ?? '').toLowerCase();
          const phone = (waMap.get(u.id) ?? '').replace(/\D/g, '');
          return (
            name.includes(q) ||
            (!!email && email.includes(q)) ||
            (!!digits && digits.length >= 4 && phone.includes(digits))
          );
        });
      }

      return users;
    }),

  inviteFriend: protectedProcedure
    .input(z.object({ email: z.string(), sendInviteEmail: z.boolean().optional() }))
    .mutation(async ({ input, ctx: { session } }) => {
      const friend = await db.user.findUnique({
        where: {
          email: input.email,
        },
      });

      if (friend) {
        return friend;
      }

      const user = await db.user.create({
        data: {
          email: input.email,
          name: input.email.split('@')[0],
        },
      });

      if (input.sendInviteEmail) {
        sendInviteEmail(input.email, session.user.name ?? session.user.email ?? '').catch((err) => {
          console.error('Error sending invite email', err);
        });
      }

      return user;
    }),

  inviteFriendByPhone: protectedProcedure
    .input(
      z.object({
        phone: z.string(),
        name: z.string().optional(),
        sendInviteWhatsApp: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Basic rate limiting via billing events (20 invites por hora)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentInvites = await db.billingEvent.count({
        where: {
          userId: ctx.session.user.id,
          eventType: 'user_invited',
          createdAt: { gte: oneHourAgo },
        },
      });
      if (recentInvites >= 20) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Muitas convites por hora. Tente novamente em alguns minutos.' });
      }

      const raw = input.phone.replace(/\D/g, '');
      // Normalize Brazilian numbers
      let digits = raw;
      if (digits.length === 11) {
        // 11999999999 -> add 55
        digits = `55${digits}`;
      } else if (digits.length === 12 && digits.startsWith('55')) {
        // 551199999999 -> already ok
      } else if (digits.length === 13 && digits.startsWith('55')) {
        // 5511 9 99999999 -> ok
      } else {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Número de telefone inválido. Use o formato 55DDDNÚMERO.' });
      }
      const e164 = `+${digits}`;

      // Try to find existing by phone (match last 11 digits)
      const last11 = digits.slice(-11);
      let userWA = await db.userWhatsApp.findFirst({
        where: { phoneNumber: { contains: last11 } },
        include: { user: true },
      });

      let user = userWA?.user ?? null;
      if (!user) {
        user = await db.user.create({
          data: {
            name: input.name?.trim() || null,
            email: null,
          },
        });
        await db.userWhatsApp.create({
          data: {
            userId: user.id,
            phoneNumber: e164,
            optIn: false, // opt-in duplo: inicia desativado
          },
        });
      } else if (!userWA) {
        // Rare case: user exists but WA não, cria
        await db.userWhatsApp.create({
          data: { userId: user.id, phoneNumber: e164, optIn: false },
        });
      }

      // Track invite event
      const { BillingService } = await import('~/server/services/billingService');
      await BillingService.trackEvent(ctx.session.user.id, 'user_invited', { phone: e164 });

      // Optional: send opt-in message via WhatsApp
      if (input.sendInviteWhatsApp) {
        try {
          const { whatsAppService } = await import('~/server/services/whatsAppService');
          await whatsAppService.sendMessage(e164, '👋 Você foi convidado para participar de um grupo no PIXME.\n\nPara receber notificações por WhatsApp, responda "SIM" para confirmar. Você pode sair a qualquer momento enviando "parar".');
        } catch (e) {
          // best-effort only
          console.error('Falha ao enviar opt-in WhatsApp:', e);
        }
      }

      return user;
    }),

  getBalancesWithFriend: protectedProcedure
    .input(z.object({ friendId: z.number() }))
    .query(async ({ input, ctx }) => {
      const balances = db.balance.findMany({
        where: {
          userId: ctx.session.user.id,
          friendId: input.friendId,
          amount: {
            not: 0,
          },
        },
      });

      return balances;
    }),

  updateUserDetail: protectedProcedure
    .input(
      z.object({
        name: z.string().optional(),
        currency: z.string().optional(),
        preferredLanguage: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const user = await db.user.update({
        where: {
          id: ctx.session.user.id,
        },
        data: {
          ...input,
        },
      });

      return user;
    }),

  // sendExpensePushNotification: protectedProcedure
  //   .input(z.object({ expenseId: z.string() }))
  //   .mutation(async ({ input }) => {
  //     sendExpensePushNotification(input.expenseId).catch((err) => {
  //       console.error('Error sending push notification', err);
  //       throw new TRPCError({
  //         code: 'INTERNAL_SERVER_ERROR',
  //         message: 'Failed to send push notification',
  //       });
  //     });
  //   }),

  getUserDetails: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const user = await db.user.findUnique({
        where: {
          id: input.userId,
        },
      });

      return user;
    }),

  submitFeedback: protectedProcedure
    .input(z.object({ feedback: z.string().min(10) }))
    .mutation(async ({ input, ctx }) => {
      await sendFeedbackEmail(input.feedback, ctx.session.user);
    }),

  getFriend: protectedProcedure
    .input(z.object({ friendId: z.number() }))
    .query(async ({ input, ctx }) => {
      const friend = await db.user.findUnique({
        where: {
          id: input.friendId,
          userBalances: {
            some: {
              friendId: ctx.session.user.id,
            },
          },
        },
      });

      return friend;
    }),

  updatePushNotification: protectedProcedure
    .input(z.object({ subscription: z.string() }))
    .mutation(async ({ input, ctx }) => {
      await db.pushNotification.upsert({
        where: {
          userId: ctx.session.user.id,
        },
        create: {
          userId: ctx.session.user.id,
          subscription: input.subscription,
        },
        update: {
          subscription: input.subscription,
        },
      });
    }),

  deleteFriend: protectedProcedure
    .input(z.object({ friendId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const friendBalances = await db.balance.findMany({
        where: {
          userId: ctx.session.user.id,
          friendId: input.friendId,
          amount: {
            not: 0,
          },
        },
      });

      if (0 < friendBalances.length) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You have outstanding balances with this friend',
        });
      }

      await db.balance.deleteMany({
        where: {
          userId: input.friendId,
          friendId: ctx.session.user.id,
        },
      });

      await db.balance.deleteMany({
        where: {
          friendId: input.friendId,
          userId: ctx.session.user.id,
        },
      });
    }),

  downloadData: protectedProcedure.mutation(async ({ ctx }) => {
    const { user } = ctx.session;

    const friends = await getCompleteFriendsDetails(user.id);
    const groups = await getCompleteGroupDetails(user.id);

    return { friends, groups };
  }),

  importUsersFromSplitWise: protectedProcedure
    .input(
      z.object({
        usersWithBalance: z.array(SplitwiseUserSchema),
        groups: z.array(SplitwiseGroupSchema),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      await importUserBalanceFromSplitWise(ctx.session.user.id, input.usersWithBalance);
      await importGroupFromSplitwise(ctx.session.user.id, input.groups);
    }),

  getWebPushPublicKey: protectedProcedure.query(() => env.WEB_PUSH_PUBLIC_KEY ?? ''),

  getWhatsAppSettings: protectedProcedure.query(async ({ ctx }) => {
    return await db.userWhatsApp.findUnique({
      where: {
        userId: ctx.session.user.id,
      },
    });
  }),

  updateWhatsAppSettings: protectedProcedure
    .input(
      z.object({
        phoneNumber: z.string(),
        optIn: z.boolean(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return await db.userWhatsApp.upsert({
        where: {
          userId: ctx.session.user.id,
        },
        update: {
          phoneNumber: input.phoneNumber,
          optIn: input.optIn,
        },
        create: {
          userId: ctx.session.user.id,
          phoneNumber: input.phoneNumber,
          optIn: input.optIn,
        },
      });
    }),

  testWhatsAppConnection: protectedProcedure.mutation(async ({ ctx }) => {
    const whatsappSettings = await db.userWhatsApp.findUnique({
      where: {
        userId: ctx.session.user.id,
      },
    });

    if (!whatsappSettings || !whatsappSettings.optIn) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'WhatsApp não configurado ou desativado',
      });
    }

    // Import the WhatsApp service dynamically to avoid import issues
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    
    try {
      await whatsAppService.sendMessage(
        whatsappSettings.phoneNumber,
        'Teste de conexão PIXME! ✅ Suas notificações estão funcionando.',
      );
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Erro ao enviar mensagem de teste',
      });
    }
  }),

  completeOnboarding: protectedProcedure
    .input(
      z.object({
        answers: z
          .object({
            pixKeyType: z.enum(['CPF', 'EMAIL', 'PHONE', 'RANDOM']).optional(),
            pixKey: z.string().optional(),
            whatsappOptIn: z.boolean().optional(),
            whatsappPhone: z.string().optional(),
            explanationMessage: z.string().optional(),
          })
          .optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      // Update via raw shape to avoid TS schema drift during development
      await db.user.update({
        where: { id: ctx.session.user.id },
        data: { onboardingCompleted: true, onboardingAnswers: input.answers ?? undefined },
      });

      // Persist admin Pix key if provided during onboarding
      const pixKey = input.answers?.pixKey;
      const pixKeyType = input.answers?.pixKeyType;
      if (pixKey && pixKeyType) {
        // Mark this key as active for the user
        await db.userPixKey.upsert({
          where: {
            // Unique constraint on [userId, pixKey]
            userId_pixKey: {
              userId: ctx.session.user.id,
              pixKey,
            } as any,
          },
          create: {
            userId: ctx.session.user.id,
            pixKey,
            pixKeyType,
            isActive: true,
          },
          update: {
            pixKeyType,
            isActive: true,
          },
        });
      }

      // Optional: persist WhatsApp settings if provided
      if (typeof input.answers?.whatsappOptIn === 'boolean' && input.answers?.whatsappPhone) {
        await db.userWhatsApp.upsert({
          where: { userId: ctx.session.user.id },
          update: { phoneNumber: input.answers.whatsappPhone, optIn: input.answers.whatsappOptIn },
          create: { userId: ctx.session.user.id, phoneNumber: input.answers.whatsappPhone, optIn: input.answers.whatsappOptIn },
        });
      }
      return { success: true };
    }),

  getUsageSummary: protectedProcedure.query(async ({ ctx }) => {
    return await LimitsService.getUserUsageSummary(ctx.session.user.id);
  }),
});

export type UserRouter = typeof userRouter;

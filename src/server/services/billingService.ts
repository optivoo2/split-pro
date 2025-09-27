/**
 * Billing service for SplitPro SaaS features
 * Tracks usage events for future billing and plan enforcement
 */

import { db } from '~/server/db';
import { logger } from '~/lib/logger';

export type BillingEventType = 
  | 'group_created'
  | 'group_member_added'
  | 'expense_created'
  | 'whatsapp_message_sent'
  | 'pix_payment_created'
  | 'user_invited';

export interface BillingEventMetadata {
  groupId?: number;
  expenseId?: string;
  amount?: bigint;
  currency?: string;
  [key: string]: unknown;
}

export class BillingService {
  /**
   * Track a billing event for future usage-based billing
   * Currently just logs events, but will be used for plan enforcement
   */
  static async trackEvent(
    userId: number,
    eventType: BillingEventType,
    metadata?: BillingEventMetadata,
    quantity = 1
  ): Promise<void> {
    try {
      await db.billingEvent.create({
        data: {
          userId,
          eventType,
          metadata: metadata ? JSON.parse(JSON.stringify(metadata, (_, v) => 
            typeof v === 'bigint' ? v.toString() : v
          )) : null,
          quantity,
        },
      });

      logger.info('Billing event tracked', {
        action: 'billing_event_tracked',
        metadata: { userId, eventType, quantity }
      });
    } catch (error) {
      logger.error('Failed to track billing event', error, {
        action: 'billing_event_failed',
        metadata: { userId, eventType, quantity }
      });
      // Don't throw - billing tracking shouldn't break the main flow
    }
  }

  /**
   * Get usage statistics for a user (for future plan enforcement)
   */
  static async getUserUsage(userId: number, fromDate?: Date): Promise<Record<string, number>> {
    const whereClause = {
      userId,
      ...(fromDate && { createdAt: { gte: fromDate } }),
    };

    const events = await db.billingEvent.groupBy({
      by: ['eventType'],
      where: whereClause,
      _sum: {
        quantity: true,
      },
    });

    return events.reduce((acc, event) => {
      acc[event.eventType] = event._sum.quantity ?? 0;
      return acc;
    }, {} as Record<string, number>);
  }

  /**
   * Check if user is within plan limits (placeholder for future enforcement)
   */
  static async checkPlanLimits(userId: number, eventType: BillingEventType): Promise<boolean> {
    // For beta, always allow
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true }
    });

    if (!user || user.plan === 'beta-free') {
      return true; // Beta users have no limits
    }

    // Future: implement actual plan limit checking
    return true;
  }

  /**
   * Get plan display info for UI
   */
  static getPlanInfo(plan: string) {
    const plans = {
      'beta-free': {
        name: 'Beta Gratuito',
        description: 'Acesso completo durante o beta',
        limits: {
          groups: 'Ilimitado',
          members: 'Ilimitado',
          whatsapp: 'Ilimitado',
        }
      },
      'pro': {
        name: 'Pro',
        description: 'Plano profissional (em breve)',
        limits: {
          groups: 'Ilimitado',
          members: 'Ilimitado',
          whatsapp: '1000/mês',
        }
      }
    };

    return plans[plan as keyof typeof plans] ?? plans['beta-free'];
  }
}

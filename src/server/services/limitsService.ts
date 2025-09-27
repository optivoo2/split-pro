/**
 * Limits service for enforcing plan-based restrictions
 * Provides soft limits for beta users with upgrade messaging
 */

import { addMonths, startOfMonth } from 'date-fns';
import { db } from '~/server/db';
import { getPlanLimits, checkLimit, type LimitCheckResult } from '~/lib/limits';

export class LimitsService {
  /**
   * Check if user can create a new group
   */
  static async canCreateGroup(userId: number): Promise<LimitCheckResult> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const limits = getPlanLimits(user.plan);
    const currentGroups = await db.groupUser.count({
      where: { userId },
    });

    return checkLimit(currentGroups, limits.maxGroups, 'grupos');
  }

  /**
   * Check if user can add members to a group
   */
  static async canAddGroupMember(userId: number, groupId: number): Promise<LimitCheckResult> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const limits = getPlanLimits(user.plan);
    const currentMembers = await db.groupUser.count({
      where: { groupId },
    });

    return checkLimit(currentMembers, limits.maxMembersPerGroup, 'membros no grupo');
  }

  /**
   * Check if user can create a new expense
   */
  static async canCreateExpense(userId: number): Promise<LimitCheckResult> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const limits = getPlanLimits(user.plan);
    const currentMonth = startOfMonth(new Date());
    
    const currentExpenses = await db.expense.count({
      where: {
        addedBy: userId,
        createdAt: {
          gte: currentMonth,
        },
        deletedAt: null,
      },
    });

    return checkLimit(currentExpenses, limits.maxExpensesPerMonth, 'despesas este mês');
  }

  /**
   * Check if user can send WhatsApp messages
   */
  static async canSendWhatsAppMessage(userId: number): Promise<LimitCheckResult> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const limits = getPlanLimits(user.plan);
    const currentMonth = startOfMonth(new Date());
    
    const currentMessages = await db.billingEvent.count({
      where: {
        userId,
        eventType: 'whatsapp_message_sent',
        createdAt: {
          gte: currentMonth,
        },
      },
    });

    return checkLimit(currentMessages, limits.maxWhatsAppMessagesPerMonth, 'mensagens WhatsApp este mês');
  }

  /**
   * Get user's current usage summary
   */
  static async getUserUsageSummary(userId: number) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true, planExpiresAt: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const limits = getPlanLimits(user.plan);
    const currentMonth = startOfMonth(new Date());

    const [groupCount, expenseCount, whatsappCount] = await Promise.all([
      db.groupUser.count({ where: { userId } }),
      db.expense.count({
        where: {
          addedBy: userId,
          createdAt: { gte: currentMonth },
          deletedAt: null,
        },
      }),
      db.billingEvent.count({
        where: {
          userId,
          eventType: 'whatsapp_message_sent',
          createdAt: { gte: currentMonth },
        },
      }),
    ]);

    return {
      plan: user.plan,
      planExpiresAt: user.planExpiresAt,
      usage: {
        groups: { current: groupCount, limit: limits.maxGroups },
        expenses: { current: expenseCount, limit: limits.maxExpensesPerMonth },
        whatsapp: { current: whatsappCount, limit: limits.maxWhatsAppMessagesPerMonth },
      },
      limits,
    };
  }
}

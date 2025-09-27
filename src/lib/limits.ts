/**
 * Account limits configuration for SplitPro plans
 * Provides soft limits for beta users with upgrade messaging
 */

export interface PlanLimits {
  maxGroups: number;
  maxMembersPerGroup: number;
  maxWhatsAppMessagesPerMonth: number;
  maxExpensesPerMonth: number;
}

export const PLAN_LIMITS: Record<string, PlanLimits> = {
  'beta-free': {
    maxGroups: 10,
    maxMembersPerGroup: 20,
    maxWhatsAppMessagesPerMonth: 100,
    maxExpensesPerMonth: 500,
  },
  'pro': {
    maxGroups: -1, // unlimited
    maxMembersPerGroup: -1,
    maxWhatsAppMessagesPerMonth: 1000,
    maxExpensesPerMonth: -1,
  },
  'enterprise': {
    maxGroups: -1,
    maxMembersPerGroup: -1,
    maxWhatsAppMessagesPerMonth: -1,
    maxExpensesPerMonth: -1,
  },
};

export function getPlanLimits(plan: string): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS['beta-free']!;
}

export function isUnlimited(limit: number): boolean {
  return limit === -1;
}

export function formatLimit(limit: number): string {
  return isUnlimited(limit) ? 'Ilimitado' : limit.toString();
}

export interface LimitCheckResult {
  allowed: boolean;
  currentUsage: number;
  limit: number;
  message?: string;
  upgradeMessage?: string;
}

export function checkLimit(
  currentUsage: number,
  limit: number,
  resourceName: string
): LimitCheckResult {
  if (isUnlimited(limit)) {
    return {
      allowed: true,
      currentUsage,
      limit,
    };
  }

  const allowed = currentUsage < limit;
  const remaining = limit - currentUsage;

  if (!allowed) {
    return {
      allowed: false,
      currentUsage,
      limit,
      message: `Limite de ${resourceName} atingido (${currentUsage}/${limit})`,
      upgradeMessage: 'Faça upgrade para criar mais!',
    };
  }

  if (remaining <= 2) {
    return {
      allowed: true,
      currentUsage,
      limit,
      message: `Restam apenas ${remaining} ${resourceName}`,
      upgradeMessage: 'Considere fazer upgrade em breve',
    };
  }

  return {
    allowed: true,
    currentUsage,
    limit,
  };
}

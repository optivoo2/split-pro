import React from 'react';
import { useTranslation } from 'next-i18next';
import { Progress } from '~/components/ui/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { api } from '~/utils/api';
import { formatLimit, isUnlimited } from '~/lib/limits';
import { Crown, Users, Receipt, MessageCircle } from 'lucide-react';

export const UsageLimits: React.FC = () => {
  const { t } = useTranslation();
  const usageQuery = api.user.getUsageSummary.useQuery();

  if (usageQuery.isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5" />
            Plano e Limites
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-2 bg-gray-200 rounded"></div>
            <div className="h-2 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!usageQuery.data) {
    return null;
  }

  const { plan, usage, planExpiresAt } = usageQuery.data;
  const planName = plan === 'beta-free' ? 'Beta Gratuito' : plan;

  const calculateProgress = (current: number, limit: number): number => {
    if (isUnlimited(limit)) return 0;
    return Math.min((current / limit) * 100, 100);
  };

  const getProgressColor = (progress: number): string => {
    if (progress >= 90) return 'bg-red-500';
    if (progress >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const usageItems = [
    {
      icon: Users,
      label: 'Grupos',
      current: usage.groups.current,
      limit: usage.groups.limit,
    },
    {
      icon: Receipt,
      label: 'Despesas (este mês)',
      current: usage.expenses.current,
      limit: usage.expenses.limit,
    },
    {
      icon: MessageCircle,
      label: 'WhatsApp (este mês)',
      current: usage.whatsapp.current,
      limit: usage.whatsapp.limit,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            Plano e Limites
          </CardTitle>
          <Badge variant={plan === 'beta-free' ? 'secondary' : 'default'}>
            {planName}
          </Badge>
        </div>
        {plan === 'beta-free' && (
          <CardDescription>
            Acesso completo durante o beta! Sem cobrança até o lançamento oficial.
          </CardDescription>
        )}
        {planExpiresAt && (
          <CardDescription>
            Expira em: {new Date(planExpiresAt).toLocaleDateString('pt-BR')}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {usageItems.map((item) => {
          const progress = calculateProgress(item.current, item.limit);
          const Icon = item.icon;
          
          return (
            <div key={item.label} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </div>
                <span className="font-medium">
                  {item.current} / {formatLimit(item.limit)}
                </span>
              </div>
              {!isUnlimited(item.limit) && (
                <div className="space-y-1">
                  <Progress 
                    value={progress} 
                    className="h-2"
                  />
                  {progress >= 75 && (
                    <p className="text-xs text-muted-foreground">
                      {progress >= 90 
                        ? '⚠️ Limite quase atingido - considere fazer upgrade'
                        : '📊 Uso elevado este período'
                      }
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
        
        {plan === 'beta-free' && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>Beta gratuito:</strong> Aproveite todos os recursos sem cobrança! 
              Quando lançarmos oficialmente, você terá opções de planos pagos.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

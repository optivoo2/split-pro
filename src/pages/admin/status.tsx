import React from 'react';
import { type GetServerSideProps } from 'next';
import MainLayout from '~/components/Layout/MainLayout';
import { db } from '~/server/db';
import { getServerAuthSession } from '~/server/auth';
import { env } from '~/env';
import { type NextPageWithUser } from '~/types';

interface AdminStatusProps {
  evoOk: boolean;
  evoInstance?: string | null;
  failedCount: number;
  messagesLast24h: { inbound: number; outbound: number };
  webhookStatus?: string;
  recentWebhookEvents: Array<{ id: string; event: string; createdAt: string }>;
  connectionHistory: Array<{ id: string; createdAt: string; details?: any }>;
}

const AdminStatusPage: NextPageWithUser<AdminStatusProps> = ({ user, evoOk, evoInstance, failedCount, messagesLast24h, recentWebhookEvents, connectionHistory }) => {
  return (
    <MainLayout title={<span>Admin • Status</span>}>
      <div className="mt-6 grid gap-4">
        <div className="rounded border p-4">
          <div className="text-sm text-gray-500">Evolution API</div>
          <div className="text-lg font-semibold">{evoOk ? 'Conectado' : 'Desconectado'}</div>
          <div className="text-xs text-gray-500">Instância: {evoInstance ?? '-'}</div>
        </div>
        <div className="rounded border p-4">
          <div className="text-sm text-gray-500">Falhas de Notificação (pendentes)</div>
          <div className="text-lg font-semibold">{failedCount}</div>
        </div>
        <div className="rounded border p-4">
          <div className="text-sm text-gray-500">Mensagens nas últimas 24h</div>
          <div className="text-lg font-semibold">OUT: {messagesLast24h.outbound} • IN: {messagesLast24h.inbound}</div>
        </div>
        <div className="rounded border p-4">
          <div className="mb-2 text-sm text-gray-500">Eventos de Webhook (recentes)</div>
          <div className="max-h-64 overflow-auto text-sm">
            {recentWebhookEvents.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b py-1">
                <span>{e.event}</span>
                <span className="text-gray-500">{new Date(e.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded border p-4">
          <div className="mb-2 text-sm text-gray-500">Histórico de Conexão</div>
          <div className="max-h-64 overflow-auto text-sm">
            {connectionHistory.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b py-1">
                <span>connection.update</span>
                <span className="text-gray-500">{new Date(c.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

AdminStatusPage.auth = true;

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  // Strict allowlist by e-mail
  const session = await getServerAuthSession(ctx as any);
  const adminEmails = (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const email = session?.user?.email?.toLowerCase();
  if (!session || !email || (adminEmails.length > 0 && !adminEmails.includes(email))) {
    return {
      redirect: {
        destination: '/home',
        permanent: false,
      },
    };
  }

  let evoOk = false;
  try {
    const { evolutionApiClient } = await import('~/server/integrations/evolutionClient');
    evoOk = await evolutionApiClient.checkConnection();
  } catch {}

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [failedCount, outbound, inbound] = await Promise.all([
    db.failedNotification.count({ where: { service: 'whatsapp', resolved: false } }),
    db.whatsAppMessage.count({ where: { direction: 'OUTBOUND', createdAt: { gte: since } } }),
    db.whatsAppMessage.count({ where: { direction: 'INBOUND', createdAt: { gte: since } } }),
  ]);
  const recentWebhookEventsRaw = await db.webhookEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  const connectionHistory = await db.webhookEvent.findMany({ where: { event: 'connection.update' }, orderBy: { createdAt: 'desc' }, take: 20 });

  return {
    props: {
      evoOk,
      evoInstance: env.EVOLUTION_INSTANCE ?? null,
      failedCount,
      messagesLast24h: { outbound, inbound },
      recentWebhookEvents: recentWebhookEventsRaw.map((e) => ({ id: e.id, event: e.event, createdAt: e.createdAt.toISOString() })),
      connectionHistory: connectionHistory.map((e) => ({ id: e.id, createdAt: e.createdAt.toISOString() })),
    },
  };
};

export default AdminStatusPage;

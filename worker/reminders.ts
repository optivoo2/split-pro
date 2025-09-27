import { db } from '~/server/db';
import { whatsAppService } from '~/server/services/whatsAppService';

// Helper to get now in America/Recife and check quiet hours
function isQuietHours(date: Date) {
  const tz = 'America/Recife';
  const hourStr = new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', hour12: false }).format(date);
  const hour = parseInt(hourStr, 10);
  return hour >= 22 || hour < 8;
}

function toBRL(amount: bigint): string {
  const val = Number(amount) / 100;
  return val.toFixed(2).replace('.', ',');
}

async function sendReminderForPayment(p: any) {
  // Get receiver pix key
  const receiverPix = await db.userPixKey.findFirst({ where: { userId: p.receiverId, isActive: true } });
  if (!receiverPix) {return;}

  // Get payer WhatsApp
  const payerWA = await db.userWhatsApp.findUnique({ where: { userId: p.payerId } });
  if (!payerWA?.phoneNumber) {return;}

  await whatsAppService.sendPaymentRequest(payerWA.phoneNumber, {
    amount: toBRL(p.amount as bigint),
    qrCodeBase64: p.qrCodeBase64 ?? undefined,
    pixKey: receiverPix.pixKey,
    paymentLink: p.paymentLink ?? undefined,
    correlationId: p.correlationId,
  });
}

async function main() {
  const now = new Date();
  if (isQuietHours(now)) {
    console.log('[Reminders] Quiet hours, skipping run');
    return;
  }

  // First reminder: >=24h and <48h
  const firstWindowFrom = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const firstWindowTo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const firstBatch = await db.pixPayment.findMany({
    where: {
      status: { in: ['PENDING', 'AWAITING_RECEIVER_CONFIRMATION'] },
      createdAt: { gte: firstWindowFrom, lte: firstWindowTo },
    },
    take: 50,
  });

  for (const p of firstBatch) {
    await sendReminderForPayment(p);
  }

  // Final reminder: >=48h and <72h
  const finalWindowFrom = new Date(now.getTime() - 72 * 60 * 60 * 1000);
  const finalWindowTo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const finalBatch = await db.pixPayment.findMany({
    where: {
      status: { in: ['PENDING', 'AWAITING_RECEIVER_CONFIRMATION'] },
      createdAt: { gte: finalWindowFrom, lte: finalWindowTo },
    },
    take: 50,
  });

  for (const p of finalBatch) {
    await sendReminderForPayment(p);
  }

  console.log('[Reminders] Completed run. First:', firstBatch.length, 'Final:', finalBatch.length);
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
main();

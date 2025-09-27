import { type NextApiRequest, type NextApiResponse } from 'next';
import { z } from 'zod';
import { db } from '~/server/db';
import { env } from '~/env';

// Evolution API webhook event schema
const evolutionWebhookSchema = z.object({
  instance: z.string(),
  event: z.string(),
  data: z.any(),
  destination: z.string().optional(),
  date_time: z.string().optional(),
  sender: z.string().optional(),
});

// Message event data schema
const messageDataSchema = z.object({
  key: z.object({
    remoteJid: z.string(),
    fromMe: z.boolean(),
    id: z.string(),
  }),
  // Accept any shape for message to allow buttonsResponseMessage, etc.
  message: z.any().optional(),
  pushName: z.string().optional(),
  messageTimestamp: z.string().optional(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Optional: verify webhook auth
    // Prefer a dedicated secret via Authorization header if configured; fallback to apikey match
    const authHeader = (req.headers['authorization'] || req.headers['Authorization']) as string | undefined;
    const apiKeyHeader = (req.headers['apikey'] || req.headers['x-api-key']) as string | undefined;
    const webhookSecret = process.env.EVOLUTION_WEBHOOK_SECRET;
    if (webhookSecret) {
      const expected = `Bearer ${webhookSecret}`;
      if (authHeader !== expected) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
    }
    // else: no secret configured -> accept but strongly recommended to set EVOLUTION_WEBHOOK_SECRET
    
    // Log for debugging (remove in production)
    // Reduce logging in production to avoid PII leakage
    console.log('[Evolution Webhook] Event:', { event: req.body?.event, instance: req.body?.instance });

    // Parse webhook data
    const webhookData = evolutionWebhookSchema.parse(req.body);
    
    // Only process events from our instance when configured
    if (env.EVOLUTION_INSTANCE && webhookData.instance !== env.EVOLUTION_INSTANCE) {
      console.log('[Evolution Webhook] Ignoring event from different instance:', webhookData.instance);
      return res.status(200).json({ success: true, message: 'Event ignored' });
    }

    // Persist webhook event (for admin logs)
    await db.webhookEvent.create({
      data: {
        event: webhookData.event,
        details: {
          instance: webhookData.instance,
        } as any,
      },
    }).catch(() => {});

    // Handle different event types
    switch (webhookData.event) {
      case 'messages.upsert':
        try { await db.webhookEvent.create({ data: { event: 'messages.upsert', details: webhookData.data as any } }); } catch {}
        await handleMessageUpsert(webhookData.data);
        break;
        
      case 'connection.update':
        try { await db.webhookEvent.create({ data: { event: 'connection.update', details: webhookData.data as any } }); } catch {}
        await handleConnectionUpdate(webhookData.data);
        break;
        
      case 'messages.update':
        try { await db.webhookEvent.create({ data: { event: 'messages.update', details: webhookData.data as any } }); } catch {}
        await handleMessageUpdate(webhookData.data);
        break;
        
      case 'qrcode.updated':
        try { await db.webhookEvent.create({ data: { event: 'qrcode.updated', details: {} as any } }); } catch {}
        await handleQRCodeUpdate(webhookData.data);
        break;
        
      default:
        console.log('[Evolution Webhook] Unhandled event type:', webhookData.event);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('[Evolution Webhook] Error processing webhook:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid webhook data', 
        details: error.errors 
      });
    }
    
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handleMessageUpsert(data: any) {
  try {
    const messageData = messageDataSchema.parse(data);
    const { key, message, pushName } = messageData;
    
    // Skip if message is from us (bot)
    if (key.fromMe) {
      console.log('[Evolution Webhook] Skipping own message');
      return;
    }
    
    // Extract phone number (remove @s.whatsapp.net or @g.us)
    const phoneNumber = key.remoteJid.replace(/@[sg]\.whatsapp\.net|@g\.us/, '');
    
    // Extract button id if present
    const buttonId: string | undefined =
      (message as any)?.buttonsResponseMessage?.selectedButtonId ||
      (message as any)?.templateButtonReplyMessage?.selectedId;

    // Get message text (fallback)
    const text =
      (message?.conversation as string | undefined) ||
      (message?.extendedTextMessage?.text as string | undefined) ||
      (message as any)?.buttonsResponseMessage?.selectedDisplayText ||
      '';
    
    if (!text) {
      console.log('[Evolution Webhook] No text in message');
      return;
    }
    
    console.log('[Evolution Webhook] Received message:', {
      from: phoneNumber,
      name: pushName,
      text: text,
    });
    
    // Store message in database (normalized)
    await db.whatsAppMessage.create({
      data: {
        messageId: key.id,
        phoneNumber: phoneNumber.replace(/\D/g, ''),
        direction: 'INBOUND',
        content: text,
        status: 'RECEIVED',
      },
    });
    
    // Find user by phone number
    const userWhatsApp = await db.userWhatsApp.findFirst({
      where: { 
        phoneNumber: {
          contains: phoneNumber.replace(/\D/g, '').slice(-11), // Get last 11 digits
        },
      },
      include: { user: true },
    });
    
    if (!userWhatsApp) {
      console.log('[Evolution Webhook] User not found for phone:', phoneNumber);
      // Could send a welcome message here
      return;
    }

    // Simple opt-in: if user exists but optIn=false and replies "SIM"
    if (userWhatsApp && (userWhatsApp as any).optIn === false) {
      const lower = text.toLowerCase();
      if (lower === 'sim' || lower === 'ok' || lower.includes('quero')) {
        await db.userWhatsApp.update({ where: { userId: userWhatsApp.userId }, data: { optIn: true } });
        const { whatsAppService } = await import('~/server/services/whatsAppService');
        await whatsAppService.sendMessage(phoneNumber, '✅ Notificações do PIXME ativadas neste WhatsApp. Você pode enviar "parar" para desativar a qualquer momento.');
        return;
      }
    }
    
    // Handle button actions first
    if (buttonId) {
      const id = String(buttonId);
      if (id.startsWith('paid:') || text.toLowerCase().includes('já paguei')) {
        const corr = id.startsWith('paid:') ? id.replace('paid:', '') : text.split(' ').pop() ?? '';
        await handlePayerClaim(corr, userWhatsApp.userId, pushName ?? 'Usuário');
        return;
      }
      if (id.startsWith('confirm_yes:') || text.toUpperCase() === 'SIM') {
        const corr = id.replace('confirm_yes:', '');
        await handleAdminConfirm(corr, userWhatsApp.userId, true);
        return;
      }
      if (id.startsWith('confirm_no:') || text.toUpperCase() === 'NÃO' || text.toUpperCase() === 'NAO') {
        const corr = id.replace('confirm_no:', '');
        await handleAdminConfirm(corr, userWhatsApp.userId, false);
        return;
      }
      if (text.toLowerCase().includes('parar') || id === 'stop') {
        await handleOptOutCommand(phoneNumber, userWhatsApp.userId);
        return;
      }
    }

    // Handle text commands
    const lowerText = text.toLowerCase();
    if (lowerText.includes('saldo') || lowerText.includes('balance')) {
      await handleBalanceCommand(phoneNumber, userWhatsApp.userId);
    } else if (lowerText.includes('ajuda') || lowerText.includes('help')) {
      await handleHelpCommand(phoneNumber);
    } else if (lowerText.includes('parar') || lowerText.includes('stop')) {
      await handleOptOutCommand(phoneNumber, userWhatsApp.userId);
    } else if (lowerText.startsWith('ja paguei') || lowerText.startsWith('já paguei')) {
      const parts = lowerText.split(' ');
      const corr = parts[parts.length - 1] ?? '';
      await handlePayerClaim(corr, userWhatsApp.userId, pushName ?? 'Usuário');
    }
    
  } catch (error) {
    console.error('[Evolution Webhook] Error handling message upsert:', error);
  }
}

async function handleConnectionUpdate(data: any) {
  try {
    const { state } = data;
    console.log('[Evolution Webhook] Connection state:', state);
    
    // Update connection status in database
    await db.whatsAppSettings.upsert({
      where: { instanceName: env.EVOLUTION_INSTANCE ?? 'default' },
      create: {
        instanceName: env.EVOLUTION_INSTANCE ?? 'default',
        status: state === 'open' ? 'CONNECTED' : 'DISCONNECTED',
      },
      update: {
        status: state === 'open' ? 'CONNECTED' : 'DISCONNECTED',
      },
    });
    
    // If disconnected, alert admin
    if (state === 'close') {
      console.error('[Evolution Webhook] WhatsApp disconnected!');
      // TODO: Send alert to admin
    }
  } catch (error) {
    console.error('[Evolution Webhook] Error handling connection update:', error);
  }
}

async function handleMessageUpdate(data: any) {
  try {
    const { key, update } = data;
    
    if (update.status) {
      // Update message delivery status (normalized)
      await db.whatsAppMessage.updateMany({
        where: { messageId: key.id },
        data: { status: mapDeliveryStatus(update.status) },
      });
    }
  } catch (error) {
    console.error('[Evolution Webhook] Error handling message update:', error);
  }
}

async function handleQRCodeUpdate(data: any) {
  try {
    const { qrcode } = data;
    console.log('[Evolution Webhook] QR Code updated');
    
    // Store QR code for admin display
    await db.whatsAppSettings.upsert({
      where: { instanceName: env.EVOLUTION_INSTANCE ?? 'default' },
      create: {
        instanceName: env.EVOLUTION_INSTANCE ?? 'default',
        qrCode: qrcode,
        status: 'CONNECTING',
      },
      update: {
        qrCode: qrcode,
        status: 'CONNECTING',
      },
    });
  } catch (error) {
    console.error('[Evolution Webhook] Error handling QR code update:', error);
  }
}

// Helper functions for commands
async function handleBalanceCommand(phoneNumber: string, userId: number) {
  try {
    console.log(`[Evolution Webhook] Processing balance request from user ${userId}`);
    
    // Import balance service
    const { getCompleteFriendsDetails } = await import('~/server/api/services/splitService');
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    
    // Get user balances
    const friendsDetails = await getCompleteFriendsDetails(userId);
    
    // Convert to WhatsApp format
    const formattedBalances: {
      friendName: string;
      amount: string;
      currency: string;
      type: 'owe' | 'owed';
    }[] = [];
    
    Object.values(friendsDetails).forEach(friend => {
      friend.balances.forEach(balance => {
        if (balance.amount !== 0n) {
          formattedBalances.push({
            friendName: friend.name || friend.email || `Usuário ${friend.id}`,
            amount: (Number(balance.amount) / 100).toFixed(2).replace('.', ','),
            currency: balance.currency,
            type: balance.amount > 0 ? 'owed' : 'owe',
          });
        }
      });
    });
    
    if (formattedBalances.length === 0) {
      // User has no outstanding balances
      const message = 
        `💰 *PIXME - Seus Saldos*\n\n` +
        `✅ Parabéns! Você está quite com todos!\n\n` +
        `📱 Ver detalhes: https://pixme.optivoo.com/balances`;
      
      await whatsAppService.sendMessage(phoneNumber, message);
    } else {
      await whatsAppService.sendBalanceSummary(phoneNumber, formattedBalances);
    }
  } catch (error) {
    console.error('[Evolution Webhook] Error handling balance command:', error);
    
    // Send fallback message
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    await whatsAppService.sendMessage(
      phoneNumber,
      `❌ Erro ao consultar saldos. Tente novamente ou acesse: https://pixme.optivoo.com/balances`
    );
  }
}

async function handleHelpCommand(phoneNumber: string) {
  try {
    console.log(`[Evolution Webhook] Processing help request for ${phoneNumber}`);
    
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    
    const helpMessage = 
      `📖 *PIXME - Comandos Disponíveis*\n\n` +
      `🔹 *saldo* - Ver seus saldos atuais\n` +
      `🔹 *ajuda* - Mostrar esta mensagem\n` +
      `🔹 *parar* - Parar de receber notificações\n\n` +
      `💡 *Como funciona:*\n` +
      `• Você recebe notificações de novas despesas\n` +
      `• Pode pagar via PIX (pagamento vai direto ao destinatário)\n` +
      `• Confirma pagamentos clicando "Já paguei"\n` +
      `• PIXME apenas coordena, não processa pagamentos\n\n` +
      `🌐 *Acesse o app:* https://pixme.optivoo.com\n` +
      `📱 *Balances:* https://pixme.optivoo.com/balances\n\n` +
      `❓ *Dúvidas?* Entre em contato pelo app.`;
    
    await whatsAppService.sendMessage(phoneNumber, helpMessage);
  } catch (error) {
    console.error('[Evolution Webhook] Error handling help command:', error);
    
    // Send fallback message
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    await whatsAppService.sendMessage(
      phoneNumber,
      `❌ Erro ao exibir ajuda. Acesse: https://pixme.optivoo.com para mais informações.`
    );
  }
}

async function handleOptOutCommand(phoneNumber: string, userId: number) {
  try {
    console.log(`[Evolution Webhook] Processing opt-out request for user ${userId}`);
    
    // Update opt-out status
    await db.userWhatsApp.update({
      where: { userId },
      data: { optIn: false },
    });
    
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    
    const confirmMessage = 
      `🔕 *PIXME - Notificações Pausadas*\n\n` +
      `✅ Pronto! Você não receberá mais notificações do PIXME via WhatsApp.\n\n` +
      `💡 *Para reativar:*\n` +
      `• Acesse https://pixme.optivoo.com\n` +
      `• Vá em Configurações → WhatsApp\n` +
      `• Ative as notificações novamente\n\n` +
      `📱 O app continuará funcionando normalmente!\n\n` +
      `⚠️ *Importante:* Você pode perder notificações importantes de pagamentos pendentes.`;
    
    await whatsAppService.sendMessage(phoneNumber, confirmMessage);
    
    console.log(`[Evolution Webhook] User ${userId} opted out successfully`);
  } catch (error) {
    console.error('[Evolution Webhook] Error handling opt-out command:', error);
    
    // Still try to send a basic confirmation
    const { whatsAppService } = await import('~/server/services/whatsAppService');
    await whatsAppService.sendMessage(
      phoneNumber,
      `✅ Notificações pausadas. Para reativar, acesse https://pixme.optivoo.com`
    );
  }
}

// Payer clicked "Já paguei" — mark awaiting receiver confirmation and ping admin
async function handlePayerClaim(correlationId: string, payerUserId: number, payerName: string) {
  if (!correlationId) {return;}
  const payment = await db.pixPayment.findFirst({ where: { correlationId } });
  if (!payment) {return;}
  if (payment.payerId !== payerUserId) {return;}
  if (payment.status !== 'PENDING') {return;}

  await db.pixPayment.update({
    where: { id: payment.id },
    data: { status: 'AWAITING_RECEIVER_CONFIRMATION' },
  });

  // Notify receiver (admin) to confirm
  const receiverWA = await db.userWhatsApp.findUnique({ where: { userId: payment.receiverId } });
  if (!receiverWA?.phoneNumber) {return;}

  const amountBRL = (Number(payment.amount) / 100).toFixed(2).replace('.', ',');
  const { whatsAppService } = await import('~/server/services/whatsAppService');
  // send confirm prompt (buttons are generic; webhook will accept SIM/NÃO text)
  await whatsAppService.sendAdminConfirmRequest(receiverWA.phoneNumber, {
    payerName,
    amount: amountBRL,
    correlationId,
  });
}

// Admin confirmed (yes/no)
async function handleAdminConfirm(correlationId: string, adminUserId: number, isYes: boolean) {
  if (!correlationId) {return;}
  const payment = await db.pixPayment.findFirst({ where: { correlationId } });
  if (!payment) {return;}
  if (payment.receiverId !== adminUserId) {return;}

  if (isYes) {
    if (payment.status === 'CONFIRMED') {return;}
    await db.pixPayment.update({
      where: { id: payment.id },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    });

    // Create settlement expense
    const { createExpense } = await import('~/server/api/services/splitService');
    await createExpense(
      {
        name: `PIX - Acerto confirmado`,
        amount: payment.amount,
        splitType: 'SETTLEMENT' as any,
        currency: 'BRL',
        participants: [
          { userId: payment.payerId, amount: -payment.amount },
          { userId: payment.receiverId, amount: payment.amount },
        ],
        paidBy: payment.receiverId,
        category: 'payment',
        groupId: null,
        expenseDate: new Date(),
      },
      payment.payerId,
    );
  } else {
    // Revert to pending so payer can try again
    await db.pixPayment.update({ where: { id: payment.id }, data: { status: 'PENDING' } });
  }
}

function mapDeliveryStatus(status: number): string {
  switch (status) {
    case 1: return 'SENT';
    case 2: return 'DELIVERED';
    case 3: return 'READ';
    case 4: return 'PLAYED';
    default: return 'UNKNOWN';
  }
}

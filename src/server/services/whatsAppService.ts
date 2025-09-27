import { env } from '~/env';
import { db } from '~/server/db';
import { evolutionApiClient, type EvolutionApiClient } from '~/server/integrations/evolutionClient';

interface WhatsAppButton {
  text: string;
  url?: string;
  id?: string; // for reply buttons routing
}

interface SendMessageOptions {
  buttons?: WhatsAppButton[];
  imageUrl?: string;
  imageBase64?: string;
}

class WhatsAppService {
  private readonly baseUrl = env.EVOLUTION_API_URL || '';
  private readonly apiKey = env.EVOLUTION_API_KEY || '';
  private readonly instanceName = env.EVOLUTION_INSTANCE || '';
  private readonly apiVersion = (process.env.EVOLUTION_API_VERSION || '1').toString();
  private isConnected = false;
  private client: EvolutionApiClient;

  constructor() {
    this.client = evolutionApiClient;
    if (!env.WHATSAPP_ENABLED) {
      console.warn('[WhatsApp] Service disabled by config (WHATSAPP_ENABLED=false).');
    }
    if (!this.apiKey) {
      console.warn('[WhatsApp] EVOLUTION_API_KEY not configured. WhatsApp service disabled.');
    }
    if (!env.EVOLUTION_API_URL) {
      console.warn('[WhatsApp] EVOLUTION_API_URL not configured.');
    }
  }

  /**
   * Check if WhatsApp instance is connected
   */
  async checkConnection(): Promise<boolean> {
    if (!env.WHATSAPP_ENABLED) return false;
    if (!this.apiKey) return false;
    const ok = await this.client.checkConnection();
    this.isConnected = ok;
    return ok;
  }

  /**
   * Resolve canonical JID for a given phone number using Evolution API
   * Falls back to local formatter when API is unavailable
   */
  private async resolveJid(phone: string): Promise<string> {
    // Try Evolution API number resolution first (best practice)
    try {
      const digits = phone.replace(/\D/g, '');
      // Try v2 first (if available)
      const tryV2 = async () => {
        const r = await fetch(`${this.baseUrl}/v2/api/chat-controller/check-is-whatsapp`, {
          method: 'POST',
          headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ numbers: [digits] }),
        });
        if (!r.ok) return undefined as undefined | { jid?: string; number?: string };
        const arr = (await r.json()) as Array<{ exists: boolean; jid?: string; number?: string }>;
        const first = arr?.[0];
        return first && first.exists ? first : undefined;
      };

      const tryV1 = async () => {
        const r = await fetch(`${this.baseUrl}/chat/whatsappNumbers/${this.instanceName}`, {
          method: 'POST',
          headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ numbers: [digits] }),
        });
        if (!r.ok) return undefined as undefined | { jid?: string; number?: string };
        const arr = (await r.json()) as Array<{ exists: boolean; jid?: string; number?: string }>;
        const first = arr?.[0];
        return first && first.exists ? first : undefined;
      };

      const first = await tryV2().catch(() => undefined) ?? await tryV1().catch(() => undefined);
      if (first?.jid) return first.jid;
    } catch (err) {
      console.warn('[WhatsApp] Number resolution error, falling back to formatter:', err);
    }

    // Fallback to local formatter
    return this.formatPhoneNumber(phone);
  }

  /**
   * Resolve the digits-only recipient number (recommended by Evolution API)
   */
  private async resolveRecipientNumber(phone: string): Promise<string> {
    try {
      const digits = phone.replace(/\D/g, '');
      // Try v2 first (if available), fallback to v1
      const tryV2 = async () => {
        const r = await fetch(`${this.baseUrl}/v2/api/chat-controller/check-is-whatsapp`, {
          method: 'POST',
          headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ numbers: [digits] }),
        });
        if (!r.ok) return undefined as undefined | string;
        const arr = (await r.json()) as Array<{ exists: boolean; number?: string }>;
        const first = arr?.[0];
        return first && first.exists && first.number ? first.number : undefined;
      };
      const tryV1 = async () => {
        const r = await fetch(`${this.baseUrl}/chat/whatsappNumbers/${this.instanceName}`, {
          method: 'POST',
          headers: { 'apikey': this.apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ numbers: [digits] }),
        });
        if (!r.ok) return undefined as undefined | string;
        const arr = (await r.json()) as Array<{ exists: boolean; number?: string }>;
        const first = arr?.[0];
        return first && first.exists && first.number ? first.number : undefined;
      };

      const resolved = await tryV2().catch(() => undefined) ?? await tryV1().catch(() => undefined);
      if (resolved) return resolved;
    } catch (err) {
      console.warn('[WhatsApp] Number resolution error:', err);
    }

    // Fallback to sanitized digits — keep E.164 for BR mobiles (55 + DDD + 9 + number)
    const onlyDigits = phone.replace(/\D/g, '');
    if (onlyDigits.startsWith('55')) return onlyDigits;
    if (onlyDigits.length === 11) return `55${onlyDigits}`; // add country code
    return onlyDigits;
  }

  /**
   * Format Brazilian phone number for WhatsApp
   */
  private formatPhoneNumber(phone: string): string {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, '');
    
    // Handle different formats
    if (digits.length === 11) {
      // Brazilian mobile: 11999999999
      return `55${digits}@s.whatsapp.net`;
    } else if (digits.length === 13 && digits.startsWith('55')) {
      // Already has country code: 5511999999999
      return `${digits}@s.whatsapp.net`;
    } else if (digits.length === 12 && digits.startsWith('55')) {
      // Old format without 9: 551199999999 -> add 9
      const ddd = digits.substring(2, 4);
      const number = digits.substring(4);
      return `55${ddd}9${number}@s.whatsapp.net`;
    }
    
    throw new Error(`Invalid Brazilian phone number: ${phone}`);
  }

  /**
   * Send text message via WhatsApp
   */
  async sendMessage(
    phoneNumber: string,
    message: string,
    options?: SendMessageOptions
  ): Promise<boolean> {
    if (!env.WHATSAPP_ENABLED) {
      console.warn('[WhatsApp] Attempted to send message while disabled.');
      return false;
    }
    try {
      // Check connection first
      if (!await this.checkConnection()) {
        console.error('[WhatsApp] Not connected, cannot send message');
        await this.storeFailedNotification(phoneNumber, message);
        return false;
      }

      // Per docs, prefer digits-only recipient number
      const recipientNumber = await this.resolveRecipientNumber(phoneNumber);
      
      const payloadV1: any = {
        number: recipientNumber,
        options: { delay: 1200, presence: 'composing' },
      };
      const payloadV2Text = { to: recipientNumber, text: message };

      // Handle different message types
      if (options?.imageUrl || options?.imageBase64) {
        // Send image with caption
        const mediaV1 = {
          number: recipientNumber,
          mediatype: 'image',
          media: options.imageBase64 ?? options.imageUrl,
          caption: message,
          options: { delay: 800, presence: 'composing' },
        };
        const mediaOk = await this.client.sendMedia(
          recipientNumber,
          options.imageBase64 ?? options.imageUrl ?? '',
          message,
          'image'
        );
        if (!mediaOk) {
          console.error('[WhatsApp] Media send failed');
          await this.storeFailedNotification(phoneNumber, message);
          return false;
        }
      } else if (options?.buttons && options.buttons.length > 0) {
        // Send message with buttons using correct Evolution API format
        const buttonPayloadV1: any = {
          number: recipientNumber,
          title: 'PIXME',
          description: message,
          footer: 'PIXME - Coordenador de Pagamentos',
          buttons: options.buttons.map((btn, index) => ({
            title: btn.text,
            displayText: btn.text,
            id: btn.id ?? `btn_${index}`,
            type: btn.url ? 'url' : 'reply',
            url: btn.url || undefined,
          })),
          delay: 1200,
        };
        const buttonPayloadV2: any = {
          to: recipientNumber,
          buttonMessage: {
            text: message,
            buttons: options.buttons.map((btn, index) => ({
              type: btn.url ? 'url' : 'reply',
              id: btn.id ?? `btn_${index}`,
              text: btn.text,
              url: btn.url || undefined,
            })),
          },
        };

        // Add media if present (for buttons with images like QR codes)
        // Optional image first already handled above when options.image* provided
        console.log('[WhatsApp] Sending button message to:', recipientNumber);
        const hasUrl = options.buttons.some((b) => !!b.url);
        const hasReply = options.buttons.some((b) => !b.url);

        // Fast path: try single v2 call when mixed types are present
        if (hasUrl && hasReply && this.apiVersion === '2') {
          const btnMixed = await this.client.sendButtons(
            recipientNumber,
            message,
            options.buttons.map(b => ({ type: b.url ? 'url' : 'reply', id: b.id ?? b.text, text: b.text, url: b.url }))
          );
          if (btnMixed) {
            await db.whatsAppMessage.create({
              data: {
                messageId: `sent_${Date.now()}`,
                phoneNumber: phoneNumber.replace(/\D/g, ''),
                direction: 'OUTBOUND',
                content: message,
                status: 'SENT',
              },
            });
            console.log('[WhatsApp] Button message sent successfully');
            return true;
          }
          // If mixed failed, fall through to split for v1
        }

        // V1 limitation: cannot mix reply + url buttons. Split into two messages if needed.
        if (hasUrl && hasReply) {
          const urlOnlyV1 = {
            ...buttonPayloadV1,
            buttons: options.buttons
              .filter((b) => !!b.url)
              .map((btn, i) => ({
                title: btn.text,
                displayText: btn.text,
                id: btn.id ?? `url_${i}`,
                type: 'url',
                url: btn.url,
              })),
          };
          const replyOnlyV1 = {
            ...buttonPayloadV1,
            buttons: options.buttons
              .filter((b) => !b.url)
              .map((btn, i) => ({
                title: btn.text,
                displayText: btn.text,
                id: btn.id ?? `reply_${i}`,
                type: 'reply',
              })),
          };

          const urlResp = await this.client.sendButtons(
            recipientNumber,
            message,
            options.buttons.filter(b => !!b.url).map(b => ({ type: 'url' as const, id: b.id ?? b.text, text: b.text, url: b.url }))
          );
          if (!urlResp) {
            console.error('[WhatsApp] URL button send failed');
          }
          const replyResp = await this.client.sendButtons(
            recipientNumber,
            message,
            options.buttons.filter(b => !b.url).map(b => ({ type: 'reply' as const, id: b.id ?? b.text, text: b.text }))
          );
          if (!replyResp) {
            console.error('[WhatsApp] Reply button send failed');
            await this.storeFailedNotification(phoneNumber, message);
            return false;
          }

          await db.whatsAppMessage.create({
            data: {
              messageId: `sent_${Date.now()}`,
              phoneNumber: phoneNumber.replace(/\D/g, ''),
              direction: 'OUTBOUND',
              content: message,
              status: 'SENT',
            },
          });
          console.log('[WhatsApp] Split button messages sent successfully');
          return true;
        }

        // Only one button type: proceed normally
        const btnResp = await this.client.sendButtons(
          recipientNumber,
          message,
          options.buttons.map(b => ({ type: b.url ? 'url' : 'reply', id: b.id ?? b.text, text: b.text, url: b.url }))
        );

        if (!btnResp) {
          console.error('[WhatsApp] Button send failed');
          await this.storeFailedNotification(phoneNumber, message);
          return false;
        }
        
        // Store sent message
        await db.whatsAppMessage.create({
          data: {
            messageId: `sent_${Date.now()}`,
            phoneNumber: phoneNumber.replace(/\D/g, ''),
            direction: 'OUTBOUND',
            content: message,
            status: 'SENT',
          },
        });

        console.log('[WhatsApp] Button message sent successfully');
        return true;
      } else {
        // Simple text message
        // no-op, handled by payloadV1/payloadV2 above
      }

      console.log('[WhatsApp] Sending text message to:', recipientNumber);
      const ok = await this.client.sendText(recipientNumber, message);
      if (!ok) {
        console.error('[WhatsApp] Send failed: text not accepted');
        await this.storeFailedNotification(phoneNumber, message);
        return false;
      }
      
      // Store sent message
      await db.whatsAppMessage.create({
        data: {
          messageId: `sent_${Date.now()}`,
          phoneNumber: phoneNumber.replace(/\D/g, ''),
          direction: 'OUTBOUND',
          content: message,
          status: 'SENT',
        },
      });

      console.log('[WhatsApp] Message sent successfully');
      return true;
    } catch (error) {
      console.error('[WhatsApp] Error sending message:', error);
      await this.storeFailedNotification(phoneNumber, message);
      return false;
    }
  }

  // postJson was replaced by evolutionApiClient

  /**
   * Send PIX payment notification with QR code
   */
  async sendPixPaymentNotification(
    phoneNumber: string,
    paymentData: {
      payerName: string;
      amount: string;
      qrCodeBase64?: string;
      pixKey?: string;
      paymentLink?: string;
    }
  ): Promise<boolean> {
    const message = 
      `💰 *PIXME - Pagamento PIX*\n\n` +
      `Olá! ${paymentData.payerName} tem um pagamento pendente:\n` +
      `*Valor:* R$ ${paymentData.amount}\n\n` +
      (paymentData.pixKey ? `*Chave PIX:* ${paymentData.pixKey}\n\n` : '') +
      `⚠️ *Importante:* O pagamento vai direto para o destinatário.\n` +
      `O PIXME apenas registra que o pagamento foi feito.\n\n` +
      `Após pagar, clique no link abaixo para confirmar:`;

    const buttons: WhatsAppButton[] = [];
    
    if (paymentData.paymentLink) {
      buttons.push({
        text: '✅ Confirmar Pagamento',
        url: paymentData.paymentLink,
      });
    }

    return this.sendMessage(
      phoneNumber,
      message,
      {
        imageBase64: paymentData.qrCodeBase64,
        buttons,
      }
    );
  }

  /**
   * Send expense notification
   */
  async sendExpenseNotification(
    phoneNumber: string,
    expenseData: {
      addedBy: string;
      expenseName: string;
      totalAmount: string;
      userShare: string;
      groupName: string;
      expenseId: string;
    }
  ): Promise<boolean> {
    const message = 
      `📊 *PIXME - Nova Despesa*\n\n` +
      `*${expenseData.addedBy}* adicionou uma despesa:\n\n` +
      `📝 *Despesa:* ${expenseData.expenseName}\n` +
      `👥 *Grupo:* ${expenseData.groupName}\n` +
      `💵 *Total:* R$ ${expenseData.totalAmount}\n` +
      `💰 *Sua parte:* R$ ${expenseData.userShare}\n\n` +
      `Veja os detalhes:`;

    const buttons: WhatsAppButton[] = [
      {
        text: '📱 Ver no App',
        url: `https://pixme.optivoo.com/expenses/${expenseData.expenseId}`,
      },
    ];

    // If user owes money, add payment button
    if (parseFloat(expenseData.userShare) > 0) {
      buttons.push({
        text: '💳 Pagar via PIX',
        url: `https://pixme.optivoo.com/pay/${expenseData.expenseId}`,
      });
    }

    return this.sendMessage(phoneNumber, message, { buttons });
  }

  /**
   * Send balance summary
   */
  async sendBalanceSummary(
    phoneNumber: string,
    balances: Array<{
      friendName: string;
      amount: string;
      currency: string;
      type: 'owe' | 'owed';
    }>
  ): Promise<boolean> {
    let message = `💰 *PIXME - Seus Saldos*\n\n`;

    const owes = balances.filter(b => b.type === 'owe');
    const owed = balances.filter(b => b.type === 'owed');

    if (owes.length > 0) {
      message += `*Você deve:*\n`;
      owes.forEach(b => {
        message += `• ${b.friendName}: ${b.currency} ${b.amount}\n`;
      });
      message += '\n';
    }

    if (owed.length > 0) {
      message += `*Devem para você:*\n`;
      owed.forEach(b => {
        message += `• ${b.friendName}: ${b.currency} ${b.amount}\n`;
      });
      message += '\n';
    }

    if (balances.length === 0) {
      message += `✅ Você está quite com todos!\n\n`;
    }

    message += `Para ver detalhes, acesse: https://pixme.optivoo.com/balances`;

    return this.sendMessage(phoneNumber, message);
  }

  /**
   * Store failed notification for retry
   */
  private async storeFailedNotification(
    phoneNumber: string,
    message: string
  ): Promise<void> {
    try {
      await db.failedNotification.create({
        data: {
          phoneNumber: phoneNumber.replace(/\D/g, ''),
          message,
          service: 'whatsapp',
          createdAt: new Date(),
        },
      });
      console.log('[WhatsApp] Stored failed notification for retry');
    } catch (error) {
      console.error('[WhatsApp] Error storing failed notification:', error);
    }
  }

  /**
   * Retry failed notifications
   */
  async retryFailedNotifications(): Promise<void> {
    if (!await this.checkConnection()) {
      console.log('[WhatsApp] Not connected, skipping retry');
      return;
    }

    const failed = await db.failedNotification.findMany({
      where: {
        service: 'whatsapp',
        resolved: false,
      },
      take: 20, // Process in small batches
    });

    console.log(`[WhatsApp] Retrying ${failed.length} failed notifications`);

    for (const notification of failed) {
      const success = await this.sendMessage(
        notification.phoneNumber,
        notification.message
      );

      if (success) {
        await db.failedNotification.update({
          where: { id: notification.id },
          data: {
            resolved: true,
            lastAttempt: new Date(),
          },
        });
      }
    }
  }

  /**
   * Send full payment request with QR and action buttons
   * - Buttons: [Ver QR/Chave] (URL when available), [Já paguei] (reply), [Parar mensagens] (reply)
   */
  async sendPaymentRequest(
    phoneNumber: string,
    data: {
      payerName?: string;
      amount: string; // formatted BRL
      qrCodeBase64?: string;
      pixKey?: string;
      paymentLink?: string;
      correlationId: string;
    }
  ): Promise<boolean> {
    const message =
      `💰 *PIXME - Pagamento PIX*\n\n` +
      `*Valor:* R$ ${data.amount}\n` +
      (data.pixKey ? `*Chave PIX:* ${data.pixKey}\n` : '') +
      `\nO pagamento vai *DIRETO* para o destinatário. O PIXME apenas registra que foi pago.`;

    const buttons: WhatsAppButton[] = [];
    if (data.paymentLink) {
      buttons.push({ text: '💳 Ver QR/Chave', url: data.paymentLink });
    }
    // Reply buttons use IDs for routing in webhook
    buttons.push({ text: '✅ Já paguei', id: `paid:${data.correlationId}` });
    buttons.push({ text: '🔕 Parar mensagens', id: 'stop' });

    // We overload button ids in payload by mapping text→ids inside sendMessage
    // so we need to include correlation/action in text mapping below
    // We’ll pass via options and let sendMessage attach media + buttons
    const ok = await this.sendMessage(phoneNumber, message, {
      imageBase64: data.qrCodeBase64,
      buttons: buttons.map((b) => ({ ...b })),
    });

    return ok;
  }

  /**
   * Send admin confirm request after payer claimed
   * Buttons: [SIM] [NÃO]
   */
  async sendAdminConfirmRequest(
    phoneNumber: string,
    data: { payerName: string; amount: string; correlationId: string }
  ): Promise<boolean> {
    const message =
      `✅ *PIXME - Confirmação de Pagamento*\n\n` +
      `*${data.payerName}* marcou como pago: R$ ${data.amount}.\n` +
      `Por favor, verifique sua conta e confirme.`;

    // Two reply buttons; webhook will parse by text
    return this.sendMessage(phoneNumber, message, {
      buttons: [
        { text: 'SIM', id: `confirm_yes:${data.correlationId}` },
        { text: 'NÃO', id: `confirm_no:${data.correlationId}` },
      ],
    });
  }
}

// Export singleton instance
export const whatsAppService = new WhatsAppService();

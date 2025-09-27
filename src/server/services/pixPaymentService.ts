import QRCode from 'qrcode';
import { db } from '~/server/db';
import { env } from '~/env';
import { TRPCError } from '@trpc/server';
// Avoid ESM nanoid in Jest by using a simple fallback
const simpleId = () => Math.random().toString(36).slice(2, 12);
import { addHours } from 'date-fns';

// Mercado Pago removido: operação 100% não-custodial

export interface CreatePixPaymentParams {
  payerId: number;
  receiverId: number;
  receiverPixKey: string;
  amount: number; // em centavos
  description?: string;
  groupId?: number;
}

export class PixPaymentService {
  /**
   * Cria um pagamento PIX não-custodial
   * IMPORTANTE: Em produção, pagamentos são SEMPRE diretos ao recebedor
   * PIXME NUNCA toca no dinheiro - apenas coordena o pagamento
   */
  async createPixPayment(params: CreatePixPaymentParams) {
    const { payerId, receiverId, receiverPixKey, amount, description } = params;
    
    // Gera ID único para rastreamento
    const correlationId = `PIXME-${simpleId()}`;
    
    // 🔒 PROTEÇÃO NÃO-CUSTODIAL: Em produção, usar APENAS PIX estático
    const isProduction = env.NODE_ENV === 'production';
    // Non-custodial lock: disable Mercado Pago in all environments
    const mercadoPagoEnabled = false;
    
    // Log de segurança para produção
    if (isProduction && env.MERCADOPAGO_ACCESS_TOKEN) {
      console.warn('🚨 AVISO DE SEGURANÇA: MERCADOPAGO_ACCESS_TOKEN definido em produção! Usando PIX estático para manter modelo não-custodial.');
    }
    
    if (!mercadoPagoEnabled) {
      // 🎯 MODO NÃO-CUSTODIAL: Gera apenas PIX estático (dinheiro vai direto ao recebedor)
      const staticQR = await this.generateStaticPixQR(
        receiverPixKey,
        amount / 100,
        correlationId
      );

      // Salva como pagamento não-custodial
      const pixPayment = await db.pixPayment.create({
        data: {
          correlationId,
          payerId,
          receiverId,
          amount: BigInt(amount),
          status: 'PENDING',
          pixKey: receiverPixKey,
          qrCode: staticQR.text,
          qrCodeBase64: staticQR.base64,
          expiresAt: addHours(new Date(), 24)
        }
      });

      return {
        success: true,
        payment: pixPayment,
        qrCode: staticQR.base64,
        isStatic: true,
        isNonCustodial: true,
        message: 'PIX gerado. O pagamento vai DIRETO para o administrador do grupo. PIXME não recebe seu dinheiro.'
      };
    }

    // Ramo Mercado Pago removido. Mantido somente fluxo estático não-custodial.
  }

  /**
   * Gera QR Code PIX estático (sem API)
   * Útil como fallback quando Mercado Pago não está disponível
   */
  async generateStaticPixQR(pixKey: string, amount: number, txId: string) {
    // Formato EMV do PIX
    const payload = this.buildPixPayload(pixKey, amount, txId);
    
    // Gera imagem QR Code
    const qrCodeBase64 = await QRCode.toDataURL(payload, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    return {
      text: payload,
      base64: qrCodeBase64
    };
  }

  /**
   * Constrói o payload PIX no formato EMV
   */
  private buildPixPayload(pixKey: string, amount: number, txId: string): string {
    // Simplificado - em produção usar biblioteca específica para EMV
    const formatField = (id: string, value: string) => {
      const length = value.length.toString().padStart(2, '0');
      return `${id}${length}${value}`;
    };

    let payload = '';
    payload += formatField('00', '01'); // Payload Format Indicator
    payload += formatField('26', this.buildMerchantAccount(pixKey)); // Merchant Account
    payload += formatField('52', '0000'); // Merchant Category Code
    payload += formatField('53', '986'); // Currency (BRL)
    
    if (amount > 0) {
      payload += formatField('54', amount.toFixed(2)); // Transaction Amount
    }
    
    payload += formatField('58', 'BR'); // Country Code
    payload += formatField('59', 'PIXME'); // Merchant Name
    payload += formatField('60', 'SAOPAULO'); // Merchant City
    payload += formatField('62', formatField('05', txId.substring(0, 25))); // Additional Data
    
    // CRC16 placeholder
    payload += '6304';
    
    // Calculate and append CRC16
    const crc = this.calculateCRC16(payload);
    payload += crc;

    return payload;
  }

  private buildMerchantAccount(pixKey: string): string {
    const gui = formatField('00', 'br.gov.bcb.pix');
    const key = formatField('01', pixKey);
    return gui + key;
  }

  private calculateCRC16(payload: string): string {
    // Implementação simplificada do CRC16-CCITT
    // Em produção, usar biblioteca específica
    let crc = 0xFFFF;
    const polynomial = 0x1021;

    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x8000) !== 0) {
          crc = (crc << 1) ^ polynomial;
        } else {
          crc = crc << 1;
        }
      }
    }

    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  }

  /**
   * Confirma um pagamento PIX manualmente
   * Usado quando o usuário clica em "Já paguei"
   */
  async confirmPaymentManually(correlationId: string, userId: number) {
    const payment = await db.pixPayment.findUnique({
      where: { correlationId }
    });

    if (!payment) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Pagamento não encontrado'
      });
    }

    if (payment.payerId !== userId) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Você não tem permissão para confirmar este pagamento'
      });
    }

    // Atualiza status para aguardando confirmação do recebedor
    await db.pixPayment.update({
      where: { correlationId },
      data: { 
        status: 'AWAITING_RECEIVER_CONFIRMATION'
      }
    });

    return {
      success: true,
      message: 'Pagamento marcado como realizado. Aguardando confirmação do recebedor.'
    };
  }

  /**
   * Processa webhook do Mercado Pago
   * Confirma pagamentos automaticamente
   */
  async processWebhook(_data: any) {
    // Mercado Pago removido; webhooks não são utilizados.
    return { processed: false };
  }

  /**
   * Cria expense de acerto quando pagamento é confirmado
   */
  private async createSettlementExpense(pixPayment: any) {
    // Importa a função do serviço de split
    const { createExpense } = await import('../api/services/splitService');
    
    await createExpense(
      {
        name: `PIX - Acerto automático`,
        amount: pixPayment.amount,
        splitType: 'SETTLEMENT' as any,
        currency: 'BRL',
        participants: [
          { userId: pixPayment.payerId, amount: -pixPayment.amount },
          { userId: pixPayment.receiverId, amount: pixPayment.amount }
        ],
        paidBy: pixPayment.receiverId,
        category: 'payment',
        groupId: null,
        expenseDate: new Date()
      },
      pixPayment.payerId
    );
  }
}

// Função helper para formatar campo EMV
function formatField(id: string, value: string): string {
  const length = value.length.toString().padStart(2, '0');
  return `${id}${length}${value}`;
}

// Exporta instância única do serviço
export const pixPaymentService = new PixPaymentService();

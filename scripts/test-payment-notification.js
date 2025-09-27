#!/usr/bin/env node

/**
 * Test real payment notification flow
 * Sends a payment notification to your WhatsApp using the corrected service
 */

import { PrismaClient } from '@prisma/client';

const DATABASE_URL = "postgresql://splitpro:password@localhost:5432/splitpro";
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: DATABASE_URL,
    },
  },
});

async function testPaymentNotification() {
  console.log('🧪 Testing Payment Notification Flow');
  console.log('====================================');

  try {
    // Get test data
    console.log('\n📊 Fetching test data...');
    
    const testUser = await prisma.user.findFirst({
      where: { email: 'test.user@pixme.com' },
      include: {
        userWhatsApp: true
      }
    });

    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin.user@pixme.com' },
      include: {
        userPixKeys: true
      }
    });

    const testPayment = await prisma.pixPayment.findFirst({
      where: { correlationId: 'TEST-123' }
    });

    if (!testUser || !adminUser || !testPayment) {
      throw new Error('Test data not found! Run setup-test-data.js first.');
    }

    console.log(`✅ Test User: ${testUser.name} (WhatsApp: ${testUser.userWhatsApp?.[0]?.phoneNumber})`);
    console.log(`✅ Admin User: ${adminUser.name} (PIX: ${adminUser.userPixKeys?.[0]?.pixKey})`);
    console.log(`✅ Test Payment: ${testPayment.correlationId} (R$ ${Number(testPayment.amount) / 100})`);

    // Test 1: Send payment notification using WhatsAppService
    console.log('\n📱 Test 1: Sending payment notification...');
    
    const paymentMessage = 
      `💰 *PIXME - Nova Despesa*\\n\\n` +
      `💵 **Valor**: R$ ${(Number(testPayment.amount) / 100).toFixed(2)}\\n` +
      `👤 **Pagar para**: ${adminUser.name}\\n` +
      `🔑 **Chave PIX**: ${adminUser.userPixKeys[0].pixKey}\\n` +
      `📄 **Descrição**: Teste de pagamento PIXME\\n\\n` +
      `⚠️ **IMPORTANTE**: O dinheiro vai DIRETO para o destinatário. PIXME não recebe seu dinheiro!`;

    // Import WhatsApp service
    const { default: WhatsAppService } = await import('../src/server/services/whatsAppService.js');
    const whatsAppService = new WhatsAppService();

    const buttons = [
      {
        id: `paid:${testPayment.correlationId}`,
        text: '✅ Já paguei'
      },
      {
        id: `view_qr:${testPayment.correlationId}`,
        text: '💳 Ver QR/Chave'
      },
      {
        id: 'stop',
        text: '🔕 Parar mensagens'
      }
    ];

    // Send to your real WhatsApp
    const result = await whatsAppService.sendMessage(
      `558${testUser.userWhatsApp[0].phoneNumber}`, // Your number: 5581997951739
      paymentMessage,
      {
        buttons: buttons,
        imageBase64: testPayment.qrCodeBase64 // Include QR code
      }
    );

    console.log('✅ Payment notification sent!');
    console.log(`📱 Message ID: ${result.messageId || 'N/A'}`);
    console.log(`🎯 Check your WhatsApp for the payment notification with buttons`);

    // Test 2: Create a reminder notification
    console.log('\n📱 Test 2: Sending reminder notification...');
    
    const reminderMessage = 
      `⏰ *PIXME - Lembrete de Pagamento*\\n\\n` +
      `Você tem um pagamento pendente:\\n` +
      `💵 **R$ ${(Number(testPayment.amount) / 100).toFixed(2)}** para ${adminUser.name}\\n\\n` +
      `⚠️ **Não esqueça**: O pagamento vai DIRETO para o destinatário!`;

    const reminderButtons = [
      {
        id: `paid:${testPayment.correlationId}`,
        text: '✅ Já paguei'
      },
      {
        id: `view_qr:${testPayment.correlationId}`,
        text: '💳 Ver PIX'
      },
      {
        id: 'stop',
        text: '🔕 Não lembrar mais'
      }
    ];

    const reminderResult = await whatsAppService.sendMessage(
      `558${testUser.userWhatsApp[0].phoneNumber}`,
      reminderMessage,
      { buttons: reminderButtons }
    );

    console.log('✅ Reminder notification sent!');
    console.log(`📱 Reminder ID: ${reminderResult.messageId || 'N/A'}`);

    console.log('\n🎯 NEXT STEPS:');
    console.log('==============');
    console.log('1. ✅ Check your WhatsApp for both messages');
    console.log('2. 📱 Click "✅ Já paguei" button');
    console.log('3. 👀 Watch server webhook logs for button response');
    console.log('4. 🔍 Check database for message storage');
    console.log('');
    console.log('💡 To monitor webhook responses:');
    console.log('   • Check WhatsAppMessage table in database');
    console.log('   • Check PixPayment status updates');
    console.log('   • Monitor admin notifications');

  } catch (error) {
    console.error('❌ Error sending payment notification:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPaymentNotification();

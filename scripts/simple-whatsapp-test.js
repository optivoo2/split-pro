#!/usr/bin/env node

/**
 * Simple test to send WhatsApp message with buttons directly
 * Bypasses complex database queries for now
 */

const EVOLUTION_API_URL = 'https://evolutionapi.optivoo.com';
const EVOLUTION_API_KEY = '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2';
const INSTANCE_NAME = 'arthur';
const YOUR_WHATSAPP = '5581997951739'; // Your real number

async function sendPaymentNotification() {
  console.log('🧪 Simple Payment Notification Test');
  console.log('===================================');
  
  try {
    // Test 1: Send real payment notification with buttons
    console.log('\n📱 Sending payment notification to your WhatsApp...');
    
    const paymentMessage = 
      `💰 *PIXME - Nova Despesa*\\n\\n` +
      `💵 **Valor**: R$ 50,00\\n` +
      `👤 **Pagar para**: Admin User\\n` +
      `🔑 **Chave PIX**: admin@pixme.com\\n` +
      `📄 **Descrição**: Teste de pagamento PIXME\\n\\n` +
      `⚠️ **IMPORTANTE**: O dinheiro vai DIRETO para o destinatário. PIXME não recebe seu dinheiro!\\n\\n` +
      `🔒 **Modo não-custodial**: Transferência direta via PIX estático.`;

    const buttonPayload = {
      number: `${YOUR_WHATSAPP}@s.whatsapp.net`,
      title: paymentMessage,
      description: '',
      footer: 'PIXME - Coordenador de Pagamentos (Não-Custodial)',
      buttons: [
        {
          title: '✅ Já paguei',
          displayText: '✅ Já paguei',
          id: 'paid:TEST-123',
          type: 'reply'
        },
        {
          title: '💳 Ver QR/Chave',
          displayText: '💳 Ver QR/Chave',
          id: 'view_qr:TEST-123', 
          type: 'reply'
        },
        {
          title: '🔕 Parar mensagens',
          displayText: '🔕 Parar mensagens',
          id: 'stop',
          type: 'reply'
        }
      ],
      options: {
        delay: 1200,
        presence: 'composing'
      }
    };

    const response = await fetch(
      `${EVOLUTION_API_URL}/message/sendButtons/${INSTANCE_NAME}`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buttonPayload),
      }
    );

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Payment notification sent successfully!');
      console.log(`📱 Message ID: ${data.key?.id || 'N/A'}`);
    } else {
      const error = await response.json();
      console.log('❌ Failed to send message:', error);
    }

    // Test 2: Send confirmation request (simulating admin notification)
    console.log('\\n📱 Test 2: Sending admin confirmation request...');
    
    const confirmMessage = 
      `🎯 *PIXME - Confirmação de Pagamento*\\n\\n` +
      `O usuário Test User (+55 81 99795-1739) informou que pagou:\\n\\n` +
      `💵 **R$ 50,00** via PIX\\n` +
      `📄 **Pagamento**: TEST-123\\n` +
      `⏰ **Data**: ${new Date().toLocaleString('pt-BR')}\\n\\n` +
      `✅ **Confirme se recebeu o pagamento:**`;

    const confirmPayload = {
      number: `${YOUR_WHATSAPP}@s.whatsapp.net`, // Sending to same number for testing
      title: confirmMessage,
      description: '',
      footer: 'PIXME - Coordenador de Pagamentos',
      buttons: [
        {
          title: '✅ SIM, recebi',
          displayText: '✅ SIM, recebi',
          id: 'confirm_yes:TEST-123',
          type: 'reply'
        },
        {
          title: '❌ NÃO recebi',
          displayText: '❌ NÃO recebi',
          id: 'confirm_no:TEST-123',
          type: 'reply'
        },
        {
          title: '🔍 Verificar depois',
          displayText: '🔍 Verificar depois',
          id: 'confirm_later:TEST-123',
          type: 'reply'
        }
      ],
      options: {
        delay: 2000,
        presence: 'composing'
      }
    };

    const confirmResponse = await fetch(
      `${EVOLUTION_API_URL}/message/sendButtons/${INSTANCE_NAME}`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(confirmPayload),
      }
    );

    if (confirmResponse.ok) {
      const confirmData = await confirmResponse.json();
      console.log('✅ Admin confirmation request sent!');
      console.log(`📱 Message ID: ${confirmData.key?.id || 'N/A'}`);
    } else {
      const confirmError = await confirmResponse.json();
      console.log('❌ Failed to send confirmation message:', confirmError);
    }

    console.log('\\n🎯 TEST COMPLETE - Next Steps:');
    console.log('===============================');
    console.log('1. ✅ Check your WhatsApp for TWO messages');
    console.log('2. 📱 Click "✅ Já paguei" on the first message');
    console.log('3. 📱 Click "✅ SIM, recebi" on the second message');
    console.log('4. 👀 Check webhook logs for responses:');
    console.log('   DATABASE_URL="postgresql://splitpro:password@localhost:5432/splitpro" \\\\');
    console.log('   npx prisma studio');
    console.log('\\n💡 Expected flow:');
    console.log('   Payment notification → User clicks "Já paguei" → Admin gets notification');
    console.log('   → Admin clicks "SIM" → Balance updates → Settlement created');

  } catch (error) {
    console.error('❌ Error in test:', error);
  }
}

sendPaymentNotification();

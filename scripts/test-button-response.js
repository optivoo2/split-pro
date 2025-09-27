#!/usr/bin/env node

/**
 * Test button response functionality
 * Tests sending buttons and receiving responses via webhook
 */

const EVOLUTION_API_URL = 'https://evolutionapi.optivoo.com';
const EVOLUTION_API_KEY = '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2';
const INSTANCE_NAME = 'arthur';

async function sendTestButtonMessage(phoneNumber) {
  if (!phoneNumber) {
    console.error('❌ Please provide a phone number: node scripts/test-button-response.js 5511999999999');
    return;
  }

  console.log('🧪 Testing Button Response Flow');
  console.log('================================');

  // Format phone number
  const formattedNumber = phoneNumber.replace(/\D/g, '');
  const whatsappNumber = formattedNumber.startsWith('55') 
    ? `${formattedNumber}@s.whatsapp.net`
    : `55${formattedNumber}@s.whatsapp.net`;

  try {
    // Test 1: Send a simple button message using correct Evolution API format
    console.log('\n📤 Test 1: Sending button message using correct Evolution API format...');
    
    const buttonPayload = {
      number: whatsappNumber,
      title: '🧪 *PIXME - Teste de Botões*',
      description: 'Este é um teste do sistema de botões do PIXME.',
      footer: 'PIXME - Coordenador de Pagamentos',
      buttons: [
        {
          title: '✅ Já paguei',
          displayText: '✅ Já paguei',
          id: 'paid:TEST-123',
          type: 'reply'
        },
        {
          title: 'SIM',
          displayText: 'SIM',
          id: 'confirm_yes:TEST-123',
          type: 'reply'
        },
        {
          title: '🔕 Parar mensagens',
          displayText: '🔕 Parar mensagens',
          id: 'stop',
          type: 'reply'
        }
      ],
      delay: 1200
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
      console.log('✅ Button message sent successfully!');
      console.log('📱 Sent to:', whatsappNumber);
      console.log('🆔 Message ID:', data.key?.id);
      console.log('📄 Full response:', JSON.stringify(data, null, 2));
    } else {
      const errorText = await response.text();
      console.error('❌ Failed to send button message:', errorText);
      return;
    }

    console.log('\n📍 Next Steps:');
    console.log('1. Check WhatsApp to see the button message');
    console.log('2. Click one of the buttons to test response');
    console.log('3. Check server logs for webhook events');
    console.log('4. Check database for stored button responses');

    // Wait a bit then send another message with media + buttons
    console.log('\n⏳ Waiting 3 seconds before Test 2...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Test 2: Send media first, then buttons (simulating PIX QR + buttons)
    console.log('\n📤 Test 2: Sending media + button message (PIX simulation)...');

    // Create a simple test QR code (base64 encoded 1x1 PNG)
    const testQRBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA8c6+gAAAAABJRU5ErkJggg==';

    // Send media first
    const mediaResponse = await fetch(
      `${EVOLUTION_API_URL}/message/sendMedia/${INSTANCE_NAME}`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          number: whatsappNumber,
          mediatype: 'image',
          media: testQRBase64,
          caption: '💰 QR Code PIX - R$ 50,00',
          options: {
            delay: 800,
            presence: 'composing',
          },
        }),
      }
    );

    if (mediaResponse.ok) {
      console.log('✅ Media (QR code) sent successfully!');
    } else {
      console.error('❌ Media send failed:', await mediaResponse.text());
    }

    // Wait before sending buttons
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Send buttons
    const pixButtonPayload = {
      number: whatsappNumber,
      title: '💰 *PIXME - Pagamento PIX*',
      description: 'Valor: R$ 50,00\\nChave PIX: test@pixme.com',
      footer: '⚠️ Pagamento vai direto ao destinatário',
      buttons: [
        {
          title: '💳 Ver QR/Chave',
          displayText: '💳 Ver QR/Chave',
          id: 'view_qr:TEST-456',
          type: 'reply'
        },
        {
          title: '✅ Já paguei',
          displayText: '✅ Já paguei',
          id: 'paid:TEST-456',
          type: 'reply'
        },
        {
          title: '🔕 Parar mensagens',
          displayText: '🔕 Parar mensagens',
          id: 'stop',
          type: 'reply'
        }
      ],
      delay: 1200
    };

    const pixResponse = await fetch(
      `${EVOLUTION_API_URL}/message/sendButtons/${INSTANCE_NAME}`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pixButtonPayload),
      }
    );

    if (pixResponse.ok) {
      const pixData = await pixResponse.json();
      console.log('✅ PIX button message sent successfully!');
      console.log('🆔 Message ID:', pixData.key?.id);
    } else {
      console.error('❌ PIX button message failed:', await pixResponse.text());
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Test webhook by checking database for messages
async function checkDatabaseMessages() {
  console.log('\n📊 Checking database for recent WhatsApp messages...');
  
  // This would require database connection in a real test
  // For now, just provide instructions
  console.log('💡 To check database messages, run:');
  console.log('   cd /root/split-pro');
  console.log('   pnpm prisma studio');
  console.log('   # Then check WhatsAppMessage table');
  console.log('');
  console.log('💡 Or run SQL query to check recent messages:');
  console.log('   SELECT * FROM "WhatsAppMessage" ORDER BY "createdAt" DESC LIMIT 10;');
}

// Main execution
async function main() {
  const phoneNumber = process.argv[2];
  
  await sendTestButtonMessage(phoneNumber);
  await checkDatabaseMessages();
  
  console.log('\n🎯 Test Complete!');
  console.log('================');
  console.log('Now test clicking the buttons in WhatsApp and check:');
  console.log('1. Server webhook logs');
  console.log('2. Database WhatsAppMessage table');
  console.log('3. Whether the correct handlers are triggered');
}

// Run the test
main().catch(console.error);

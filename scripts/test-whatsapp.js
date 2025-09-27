#!/usr/bin/env node

/**
 * Test script for WhatsApp integration
 * Usage: node scripts/test-whatsapp.js
 */

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL || 'http://localhost:8088';
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY || '';
const INSTANCE_NAME = process.env.EVOLUTION_INSTANCE || 'local';
const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://host.docker.internal:3000/api/webhooks/evolution';
const WEBHOOK_SECRET = process.env.EVOLUTION_WEBHOOK_SECRET || '';

async function checkConnection() {
  console.log('🔍 Checking WhatsApp connection...');
  
  try {
    const response = await fetch(
      `${EVOLUTION_API_URL}/instance/connectionState/${INSTANCE_NAME}`,
      {
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );
    
    const data = await response.json();
    console.log('📱 Connection response:', JSON.stringify(data, null, 2));
    
    // Check the actual state from the response structure
    const state = data?.instance?.state || data?.state;
    
    if (state === 'open') {
      console.log('✅ WhatsApp is connected!');
      return true;
    } else {
      console.log('❌ WhatsApp is not connected. State:', state);
      
      if (state === 'connecting' || !state) {
        console.log('📸 Get QR Code at:');
        console.log(`${EVOLUTION_API_URL}/instance/qrcode/${INSTANCE_NAME}`);
      }
      return false;
    }
  } catch (error) {
    console.error('❌ Error checking connection:', error instanceof Error ? error.message : String(error));
    return false;
  }
}

async function setWebhook() {
  console.log('\n🔗 Setting up webhook...');
  
  try {
    // Prefer v2 global webhook set; fallback to v1 per-instance
    const response = await fetch(
      `${EVOLUTION_API_URL}/v2/api/webhook/set`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
          ...(WEBHOOK_SECRET ? { 'authorization': `Bearer ${WEBHOOK_SECRET}` } : {}),
        },
        body: JSON.stringify({
          url: WEBHOOK_URL,
          events: ['messages.upsert', 'messages.update', 'connection.update', 'qrcode.updated'],
        }),
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Webhook configured successfully!');
      console.log('📍 Webhook URL:', WEBHOOK_URL);
      console.log('📋 Response:', data);
    } else {
      console.error('❌ Failed to set webhook:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error setting webhook:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * @param {string} phoneNumber
 */
async function sendTestMessage(phoneNumber) {
  console.log('\n📤 Sending test message...');
  
  if (!phoneNumber) {
    console.log('⚠️  No phone number provided. Skipping test message.');
    console.log('   To send a test, run: node scripts/test-whatsapp.js 5511999999999');
    return;
  }
  
  // Format phone number
  const formattedNumber = phoneNumber.replace(/\D/g, '');
  const whatsappNumber = formattedNumber.startsWith('55') 
    ? `${formattedNumber}@s.whatsapp.net`
    : `55${formattedNumber}@s.whatsapp.net`;
  
  try {
    const response = await fetch(
      `${EVOLUTION_API_URL}/v2/api/message-controller/send-text`,
      {
        method: 'POST',
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: whatsappNumber.replace('@s.whatsapp.net', ''),
          text: `🚀 *PIXME - Teste de Integração*\n\n` +
                `✅ WhatsApp conectado com sucesso!\n` +
                `📱 Instância: ${INSTANCE_NAME}\n` +
                `🔗 Webhook: ${WEBHOOK_URL}\n` +
                `⏰ Horário: ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}\n\n` +
                `💰 Agora você receberá notificações de:\n` +
                `• Novas despesas\n` +
                `• Pagamentos PIX\n` +
                `• Atualizações de saldo\n\n` +
                `Digite *ajuda* para ver os comandos disponíveis.`,
          // v2 accepts just to/text; presence is optional
        }),
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Test message sent successfully!');
      console.log('📱 Sent to:', whatsappNumber);
      console.log('🆔 Message ID:', data.key?.id);
    } else {
      console.error('❌ Failed to send message:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error sending message:', error instanceof Error ? error.message : String(error));
  }
}

async function getWebhookInfo() {
  console.log('\n📊 Getting webhook information...');
  
  try {
    // Try v2 global get first; fallback to v1 per-instance
    const response = await fetch(
      `${EVOLUTION_API_URL}/v2/api/webhook/get`,
      {
        headers: {
          'apikey': EVOLUTION_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      console.log('📋 Current webhook configuration:');
      console.log(JSON.stringify(data, null, 2));
    } else {
      console.log('⚠️  No webhook configured yet');
    }
  } catch (error) {
    console.error('❌ Error getting webhook info:', error instanceof Error ? error.message : String(error));
  }
}

// Main execution
async function main() {
  console.log('========================================');
  console.log('🎯 PIXME WhatsApp Integration Test');
  console.log('========================================');
  
  // Check connection
  const isConnected = await checkConnection();
  
  // Get webhook info
  await getWebhookInfo();
  
  // Set webhook
  await setWebhook();
  
  // Send test message if phone number provided
  const phoneNumber = process.argv[2];
  if (isConnected && phoneNumber) {
    await sendTestMessage(phoneNumber);
  } else if (!isConnected) {
    console.log('\n⚠️  WhatsApp not connected. Please scan QR code first.');
  }
  
  console.log('\n========================================');
  console.log('✅ Test completed!');
  console.log('========================================');
  
  console.log('\n📝 Next steps:');
  console.log('1. Make sure WhatsApp is connected (scan QR if needed)');
  console.log('2. Check your server logs for webhook events');
  console.log('3. Send a message to your WhatsApp to test incoming messages');
  console.log('4. Monitor the database for stored messages');
}

// Run the test
main().catch(console.error);

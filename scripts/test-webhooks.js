#!/usr/bin/env node

/**
 * Test script for PIXME webhook endpoints
 * This script tests both Mercado Pago and Evolution API webhook handlers
 */

const BASE_URL = 'http://localhost:3000';

/**
 * Test Mercado Pago webhook endpoint
 */
async function testMercadoPagoWebhook() {
  console.log('\n🔔 Testing Mercado Pago Webhook...');
  
  const testPayload = {
    id: 'test_payment_123',
    live_mode: false,
    type: 'payment',
    date_created: new Date().toISOString(),
    application_id: 'test_app',
    user_id: 'test_user',
    version: 1,
    api_version: 'v1',
    action: 'payment.updated',
    data: {
      id: 'test_payment_123'
    }
  };

  try {
    const response = await fetch(`${BASE_URL}/api/webhooks/mercadopago`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MercadoPago/1.0',
      },
      body: JSON.stringify(testPayload),
    });

    if (response.ok) {
      console.log('✅ Mercado Pago webhook endpoint is responding');
      console.log('📋 Status:', response.status);
    } else {
      console.log('⚠️  Mercado Pago webhook returned:', response.status);
      console.log('📄 Response:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error testing Mercado Pago webhook:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test Evolution API webhook endpoint
 */
async function testEvolutionWebhook() {
  console.log('\n📱 Testing Evolution API Webhook...');
  
  const testPayload = {
    instance: 'arthur',
    data: {
      key: {
        remoteJid: '5511999999999@s.whatsapp.net',
        fromMe: false,
        id: 'test_message_123'
      },
      pushName: 'Test User',
      message: {
        conversation: 'Test message from webhook'
      },
      messageType: 'conversation',
      messageTimestamp: Math.floor(Date.now() / 1000)
    },
    destination: 'arthur',
    date_time: new Date().toISOString(),
    sender: '5511999999999',
    server_url: 'https://evolutionapi.optivoo.com',
    apikey: 'test-api-key',
    event: 'messages.upsert'
  };

  try {
    const response = await fetch(`${BASE_URL}/api/webhooks/evolution`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Evolution-API/1.0',
      },
      body: JSON.stringify(testPayload),
    });

    if (response.ok) {
      console.log('✅ Evolution API webhook endpoint is responding');
      console.log('📋 Status:', response.status);
    } else {
      console.log('⚠️  Evolution API webhook returned:', response.status);
      console.log('📄 Response:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error testing Evolution API webhook:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test connection state webhook
 */
async function testConnectionStateWebhook() {
  console.log('\n🔗 Testing Connection State Webhook...');
  
  const testPayload = {
    instance: 'arthur',
    data: {
      state: 'open'
    },
    destination: 'arthur',
    date_time: new Date().toISOString(),
    server_url: 'https://evolutionapi.optivoo.com',
    apikey: 'test-api-key',
    event: 'connection.update'
  };

  try {
    const response = await fetch(`${BASE_URL}/api/webhooks/evolution`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Evolution-API/1.0',
      },
      body: JSON.stringify(testPayload),
    });

    if (response.ok) {
      console.log('✅ Connection state webhook is responding');
      console.log('📋 Status:', response.status);
    } else {
      console.log('⚠️  Connection state webhook returned:', response.status);
      console.log('📄 Response:', await response.text());
    }
  } catch (error) {
    console.error('❌ Error testing connection state webhook:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test server health
 */
async function testServerHealth() {
  console.log('\n🏥 Testing Server Health...');
  
  try {
    const response = await fetch(`${BASE_URL}/api/auth/signin`, {
      method: 'GET',
    });

    if (response.ok) {
      console.log('✅ Server is running and accessible');
    } else {
      console.log('⚠️  Server returned:', response.status);
    }
  } catch (error) {
    console.error('❌ Server is not accessible:', error instanceof Error ? error.message : String(error));
    console.log('💡 Make sure the development server is running with: npm run dev');
    return false;
  }
  return true;
}

/**
 * Main test execution
 */
async function main() {
  console.log('========================================');
  console.log('🧪 PIXME Webhook Testing Suite');
  console.log('========================================');
  
  const serverHealthy = await testServerHealth();
  
  if (!serverHealthy) {
    console.log('\n❌ Cannot proceed with webhook tests - server is not running');
    process.exit(1);
  }

  await testMercadoPagoWebhook();
  await testEvolutionWebhook();
  await testConnectionStateWebhook();
  
  console.log('\n========================================');
  console.log('✅ Webhook testing completed!');
  console.log('========================================');
  console.log('\n📝 Next Steps:');
  console.log('1. Configure production webhook URLs:');
  console.log('   - Mercado Pago: https://pixme.optivoo.com/api/webhooks/mercadopago');
  console.log('   - Evolution API: https://pixme.optivoo.com/api/webhooks/evolution');
  console.log('2. Test with real payloads in production');
  console.log('3. Monitor webhook logs for any issues');
}

// Run the tests
main().catch(console.error);

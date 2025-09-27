#!/usr/bin/env node

/**
 * Simulate webhook button responses to test our handling logic
 * This tests the webhook endpoint without requiring real WhatsApp messages
 */

async function simulateWebhookButtonResponse() {
  console.log('🧪 Testing Webhook Button Response Handling');
  console.log('==========================================');

  const WEBHOOK_URL = 'https://pixme.optivoo.com/api/webhooks/evolution';

  // Test 1: Simulate "Já paguei" button response
  console.log('\n📤 Test 1: Simulating "Já paguei" button response...');

  const paidButtonResponse = {
    instance: 'arthur',
    event: 'messages.upsert',
    data: {
      key: {
        remoteJid: '5511999999999@s.whatsapp.net',
        fromMe: false,
        id: 'TEST_MESSAGE_ID_001'
      },
      message: {
        buttonsResponseMessage: {
          selectedButtonId: 'paid:TEST-123',
          selectedDisplayText: '✅ Já paguei'
        }
      },
      pushName: 'Test User',
      messageTimestamp: Date.now().toString()
    },
    destination: 'webhook',
    date_time: new Date().toISOString()
  };

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2' // Evolution API key
      },
      body: JSON.stringify(paidButtonResponse)
    });

    if (response.ok) {
      const result = await response.text();
      console.log('✅ "Já paguei" webhook processed successfully!');
      console.log('📄 Response:', result);
    } else {
      console.error('❌ "Já paguei" webhook failed:', response.status, await response.text());
    }
  } catch (error) {
    console.error('❌ "Já paguei" webhook error:', error.message);
  }

  // Wait before next test
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 2: Simulate admin "SIM" confirmation response
  console.log('\n📤 Test 2: Simulating admin "SIM" confirmation response...');

  const adminConfirmResponse = {
    instance: 'arthur',
    event: 'messages.upsert',
    data: {
      key: {
        remoteJid: '5511888888888@s.whatsapp.net',
        fromMe: false,
        id: 'TEST_MESSAGE_ID_002'
      },
      message: {
        buttonsResponseMessage: {
          selectedButtonId: 'confirm_yes:TEST-123',
          selectedDisplayText: 'SIM'
        }
      },
      pushName: 'Admin User',
      messageTimestamp: Date.now().toString()
    },
    destination: 'webhook',
    date_time: new Date().toISOString()
  };

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2'
      },
      body: JSON.stringify(adminConfirmResponse)
    });

    if (response.ok) {
      const result = await response.text();
      console.log('✅ Admin "SIM" webhook processed successfully!');
      console.log('📄 Response:', result);
    } else {
      console.error('❌ Admin "SIM" webhook failed:', response.status, await response.text());
    }
  } catch (error) {
    console.error('❌ Admin "SIM" webhook error:', error.message);
  }

  // Wait before next test
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 3: Simulate "parar" opt-out response
  console.log('\n📤 Test 3: Simulating "parar" opt-out response...');

  const optOutResponse = {
    instance: 'arthur',
    event: 'messages.upsert',
    data: {
      key: {
        remoteJid: '5511777777777@s.whatsapp.net',
        fromMe: false,
        id: 'TEST_MESSAGE_ID_003'
      },
      message: {
        buttonsResponseMessage: {
          selectedButtonId: 'stop',
          selectedDisplayText: '🔕 Parar mensagens'
        }
      },
      pushName: 'User Opt-out',
      messageTimestamp: Date.now().toString()
    },
    destination: 'webhook',
    date_time: new Date().toISOString()
  };

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2'
      },
      body: JSON.stringify(optOutResponse)
    });

    if (response.ok) {
      const result = await response.text();
      console.log('✅ Opt-out webhook processed successfully!');
      console.log('📄 Response:', result);
    } else {
      console.error('❌ Opt-out webhook failed:', response.status, await response.text());
    }
  } catch (error) {
    console.error('❌ Opt-out webhook error:', error.message);
  }

  // Test 4: Simulate text command (saldo)
  console.log('\n📤 Test 4: Simulating text command "saldo"...');

  const textCommandResponse = {
    instance: 'arthur',
    event: 'messages.upsert',
    data: {
      key: {
        remoteJid: '5511666666666@s.whatsapp.net',
        fromMe: false,
        id: 'TEST_MESSAGE_ID_004'
      },
      message: {
        conversation: 'saldo'
      },
      pushName: 'Balance User',
      messageTimestamp: Date.now().toString()
    },
    destination: 'webhook',
    date_time: new Date().toISOString()
  };

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2'
      },
      body: JSON.stringify(textCommandResponse)
    });

    if (response.ok) {
      const result = await response.text();
      console.log('✅ Text command webhook processed successfully!');
      console.log('📄 Response:', result);
    } else {
      console.error('❌ Text command webhook failed:', response.status, await response.text());
    }
  } catch (error) {
    console.error('❌ Text command webhook error:', error.message);
  }
}

// Test connection update
async function simulateConnectionUpdate() {
  console.log('\n📤 Test 5: Simulating connection update...');

  const connectionUpdate = {
    instance: 'arthur',
    event: 'connection.update',
    data: {
      state: 'open'
    },
    date_time: new Date().toISOString()
  };

  try {
    const response = await fetch('https://pixme.optivoo.com/api/webhooks/evolution', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': '2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2'
      },
      body: JSON.stringify(connectionUpdate)
    });

    if (response.ok) {
      const result = await response.text();
      console.log('✅ Connection update webhook processed successfully!');
      console.log('📄 Response:', result);
    } else {
      console.error('❌ Connection update webhook failed:', response.status, await response.text());
    }
  } catch (error) {
    console.error('❌ Connection update webhook error:', error.message);
  }
}

// Main execution
async function main() {
  await simulateWebhookButtonResponse();
  await simulateConnectionUpdate();
  
  console.log('\n🎯 Webhook Simulation Tests Complete!');
  console.log('===================================');
  console.log('Check the server logs to see if:');
  console.log('1. Button responses were properly extracted');
  console.log('2. Correct handlers were called');
  console.log('3. Database entries were created');
  console.log('4. Users were found or not found appropriately');
}

// Run the tests
main().catch(console.error);

#!/usr/bin/env node

/**
 * Monitor webhook responses from button clicks
 * This polls the database to see when button responses are received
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

let lastCheckTime = new Date();
let monitoringActive = true;

async function monitorWebhookResponses() {
  console.log('🔍 Monitoring WhatsApp webhook responses...');
  console.log('=========================================');
  console.log('⏰ Started monitoring at:', new Date().toISOString());
  console.log('📱 Waiting for button clicks from +5581997951739...');
  console.log('\\n🛑 Press Ctrl+C to stop monitoring\\n');

  const checkInterval = setInterval(async () => {
    try {
      // Check for new WhatsApp messages since last check
      const newMessages = await prisma.whatsAppMessage.findMany({
        where: {
          createdAt: {
            gte: lastCheckTime
          }
        },
        orderBy: {
          createdAt: 'asc'
        },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          }
        }
      });

      if (newMessages.length > 0) {
        console.log(`\\n📨 ${newMessages.length} new WhatsApp message(s) received:`);
        console.log('='.repeat(50));

        for (const message of newMessages) {
          console.log(`\\n📞 From: ${message.fromNumber}`);
          console.log(`👤 User: ${message.user?.name || 'Unknown'} (${message.user?.email || 'N/A'})`);
          console.log(`📝 Type: ${message.messageType}`);
          console.log(`📄 Content: ${message.content ? message.content.substring(0, 100) : 'N/A'}${message.content?.length > 100 ? '...' : ''}`);
          console.log(`⏰ Received: ${message.createdAt.toLocaleString('pt-BR')}`);
          
          // Check if it's a button response
          if (message.messageType === 'buttonsResponseMessage' && message.content) {
            console.log('🎯 **BUTTON RESPONSE DETECTED!**');
            try {
              const buttonData = JSON.parse(message.content);
              console.log(`\\n🔘 Button ID: ${buttonData.selectedButtonId}`);
              console.log(`📱 Button Text: ${buttonData.selectedDisplayText}`);
              
              // Analyze button action
              if (buttonData.selectedButtonId?.startsWith('paid:')) {
                console.log('✅ **USER MARKED AS PAID**');
                const paymentId = buttonData.selectedButtonId.replace('paid:', '');
                console.log(`💳 Payment ID: ${paymentId}`);
                
                // Check if PIX payment status was updated
                const pixPayment = await prisma.pixPayment.findFirst({
                  where: { correlationId: paymentId }
                });
                
                if (pixPayment) {
                  console.log(`💰 PIX Payment Status: ${pixPayment.status}`);
                  console.log(`💵 Amount: R$ ${(Number(pixPayment.amount) / 100).toFixed(2)}`);
                }
                
              } else if (buttonData.selectedButtonId?.startsWith('confirm_yes:')) {
                console.log('✅ **ADMIN CONFIRMED PAYMENT**');
                const paymentId = buttonData.selectedButtonId.replace('confirm_yes:', '');
                console.log(`💳 Payment ID: ${paymentId}`);
                
              } else if (buttonData.selectedButtonId?.startsWith('confirm_no:')) {
                console.log('❌ **ADMIN DENIED PAYMENT**');
                
              } else if (buttonData.selectedButtonId === 'stop') {
                console.log('🔕 **USER OPTED OUT OF MESSAGES**');
                
              } else {
                console.log(`🔍 **OTHER BUTTON**: ${buttonData.selectedButtonId}`);
              }
              
            } catch (parseError) {
              console.log('⚠️ Could not parse button data:', parseError.message);
            }
          }
          
          console.log('-'.repeat(30));
        }

        // Update last check time
        lastCheckTime = newMessages[newMessages.length - 1].createdAt;
      }

      // Also check for PIX payment status updates
      const recentPixUpdates = await prisma.pixPayment.findMany({
        where: {
          updatedAt: {
            gte: new Date(Date.now() - 10000) // Last 10 seconds
          },
          correlationId: {
            in: ['TEST-123', 'TEST-456']
          }
        },
        orderBy: {
          updatedAt: 'desc'
        }
      });

      if (recentPixUpdates.length > 0) {
        console.log(`\\n💳 PIX Payment Updates:`);
        for (const payment of recentPixUpdates) {
          console.log(`🔄 ${payment.correlationId}: ${payment.status} (R$ ${(Number(payment.amount) / 100).toFixed(2)})`);
        }
      }

    } catch (error) {
      console.error('❌ Error monitoring responses:', error);
    }
  }, 2000); // Check every 2 seconds

  // Handle Ctrl+C gracefully
  process.on('SIGINT', async () => {
    console.log('\\n\\n🛑 Stopping monitoring...');
    clearInterval(checkInterval);
    await prisma.$disconnect();
    process.exit(0);
  });
}

// Show current database state
async function showCurrentState() {
  console.log('\\n📊 Current Database State:');
  console.log('==========================');
  
  const messageCount = await prisma.whatsAppMessage.count();
  const pixPayments = await prisma.pixPayment.findMany({
    where: {
      correlationId: { in: ['TEST-123', 'TEST-456'] }
    }
  });
  
  console.log(`📨 Total WhatsApp Messages: ${messageCount}`);
  console.log(`💳 Test PIX Payments:`);
  
  for (const payment of pixPayments) {
    console.log(`   • ${payment.correlationId}: ${payment.status} (R$ ${(Number(payment.amount) / 100).toFixed(2)})`);
  }
  console.log('');
}

async function main() {
  await showCurrentState();
  await monitorWebhookResponses();
}

main().catch(console.error);

#!/usr/bin/env node

/**
 * Set up test database entries for WhatsApp button testing
 * This creates the necessary User, UserWhatsApp, and PixPayment entries
 */

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function setupTestData() {
  console.log('🗃️  Setting up test database entries for WhatsApp testing');
  console.log('========================================================');

  try {
    // Clean up existing test data first
    console.log('\n🧹 Cleaning up existing test data...');
    
    await prisma.pixPayment.deleteMany({
      where: {
        correlationId: {
          startsWith: 'TEST-'
        }
      }
    });

    await prisma.userWhatsApp.deleteMany({
      where: {
        phoneNumber: {
          in: ['81997951739', '5581997951739']
        }
      }
    });

    // Create test users (upsert to avoid duplicates)
    console.log('\n👤 Creating/updating test users...');
    
    const testUser = await prisma.user.upsert({
      where: { email: 'test.user@pixme.com' },
      update: {
        name: 'Test User',
      },
      create: {
        name: 'Test User',
        email: 'test.user@pixme.com',
      }
    });
    
    console.log(`✅ Test User created: ID ${testUser.id} - ${testUser.name} (${testUser.email})`);

    const adminUser = await prisma.user.upsert({
      where: { email: 'admin.user@pixme.com' },
      update: {
        name: 'Admin User',
      },
      create: {
        name: 'Admin User', 
        email: 'admin.user@pixme.com',
      }
    });
    
    console.log(`✅ Admin User created: ID ${adminUser.id} - ${adminUser.name} (${adminUser.email})`);

    // Create WhatsApp entries
    console.log('\n📱 Creating WhatsApp entries...');
    
    const userWhatsApp = await prisma.userWhatsApp.create({
      data: {
        userId: testUser.id,
        phoneNumber: '81997951739', // Last 11 digits format for matching
        optIn: true
      }
    });
    
    console.log(`✅ UserWhatsApp created for phone: ${userWhatsApp.phoneNumber}`);

    // Create admin WhatsApp entry (using fake number for admin)
    const adminWhatsApp = await prisma.userWhatsApp.create({
      data: {
        userId: adminUser.id,
        phoneNumber: '81888888888', // Fake admin number for testing
        optIn: true
      }
    });
    
    console.log(`✅ Admin UserWhatsApp created for phone: ${adminWhatsApp.phoneNumber}`);

    // Create test PIX key for admin (receiver)
    console.log('\n🔑 Creating test PIX keys...');
    
    const adminPixKey = await prisma.userPixKey.create({
      data: {
        userId: adminUser.id,
        pixKey: 'admin@pixme.com',
        pixKeyType: 'EMAIL'
      }
    });
    
    console.log(`✅ Admin PIX key created: ${adminPixKey.pixKey}`);

    // Create test PIX payments with correlation IDs matching our button tests
    console.log('\n💳 Creating test PIX payments...');
    
    const testPayment1 = await prisma.pixPayment.create({
      data: {
        correlationId: 'TEST-123',
        payerId: testUser.id,
        receiverId: adminUser.id,
        amount: BigInt(5000), // R$ 50.00 in centavos
        status: 'PENDING',
        pixKey: adminPixKey.pixKey,
        qrCode: '00020126580014BR.GOV.BCB.PIX0136admin@pixme.com5204000053039865802BR5910PIXME TEST6009SAO PAULO62140510TEST-12363041234',
        qrCodeBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA8c6+gAAAAABJRU5ErkJggg==',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
      }
    });
    
    console.log(`✅ Test PIX payment created: ${testPayment1.correlationId} - R$ ${Number(testPayment1.amount) / 100}`);

    const testPayment2 = await prisma.pixPayment.create({
      data: {
        correlationId: 'TEST-456', 
        payerId: testUser.id,
        receiverId: adminUser.id,
        amount: BigInt(2500), // R$ 25.00 in centavos
        status: 'PENDING',
        pixKey: adminPixKey.pixKey,
        qrCode: '00020126580014BR.GOV.BCB.PIX0136admin@pixme.com5204000053039865802BR5910PIXME TEST6009SAO PAULO62140510TEST-45663041234',
        qrCodeBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA8c6+gAAAAABJRU5ErkJggg==',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }
    });
    
    console.log(`✅ Test PIX payment created: ${testPayment2.correlationId} - R$ ${Number(testPayment2.amount) / 100}`);

    // Update WhatsApp settings to mark connection as active
    console.log('\n⚙️  Updating WhatsApp settings...');
    
    await prisma.whatsAppSettings.upsert({
      where: { instanceName: 'arthur' },
      update: {
        status: 'CONNECTED'
      },
      create: {
        instanceName: 'arthur',
        status: 'CONNECTED'
      }
    });
    
    console.log('✅ WhatsApp settings updated');

    console.log('\n🎯 Test Data Setup Complete!');
    console.log('============================');
    console.log(`📱 Your WhatsApp: +5581997951739 → User ID ${testUser.id}`);
    console.log(`👤 Test User: ${testUser.name} (${testUser.email})`);
    console.log(`👨‍💼 Admin User: ${adminUser.name} (${adminUser.email})`);
    console.log(`💳 PIX Payment 1: TEST-123 (R$ 50.00) - Status: ${testPayment1.status}`);
    console.log(`💳 PIX Payment 2: TEST-456 (R$ 25.00) - Status: ${testPayment2.status}`);
    console.log('\n📍 Ready for button testing!');
    
    return {
      testUser,
      adminUser, 
      testPayment1,
      testPayment2,
      userWhatsApp,
      adminWhatsApp
    };

  } catch (error) {
    console.error('❌ Error setting up test data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Main execution  
setupTestData()
  .then(() => {
    console.log('\n✅ Setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  });

export { setupTestData };

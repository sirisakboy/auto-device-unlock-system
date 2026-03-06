// ===========================================
// Seed Database - Initial Features
// ===========================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const features = [
  // Free Features
  {
    name: 'dark_mode',
    displayName: 'Dark Mode',
    description: 'เปิดใช้งานโหมดมืด',
    price: 0,
    duration: null,
    category: 'display',
    metadata: JSON.stringify({ icon: 'moon', color: '#1a1a2e' }),
  },
  {
    name: 'notifications',
    displayName: 'Push Notifications',
    description: 'รับการแจ้งเตือนแบบ push',
    price: 0,
    duration: null,
    category: 'general',
    metadata: JSON.stringify({ icon: 'bell', color: '#4CAF50' }),
  },
  
  // Premium Themes
  {
    name: 'premium_theme_blue',
    displayName: 'Blue Premium Theme',
    description: 'ธีมสีน้ำเงินพรีเมียม',
    price: 50,
    duration: null,
    category: 'theme',
    metadata: JSON.stringify({ icon: 'palette', color: '#2196F3' }),
  },
  {
    name: 'premium_theme_dark',
    displayName: 'Dark Premium Theme',
    description: 'ธีมมืดพรีเมียม',
    price: 50,
    duration: null,
    category: 'theme',
    metadata: JSON.stringify({ icon: 'moon', color: '#2d3436' }),
  },
  {
    name: 'premium_theme_light',
    displayName: 'Light Premium Theme',
    description: 'ธีมสว่างพรีเมียม',
    price: 50,
    duration: null,
    category: 'theme',
    metadata: JSON.stringify({ icon: 'sun', color: '#ffecb3' }),
  },
  
  // Subscriptions
  {
    name: 'vip_7days',
    displayName: 'VIP Access (7 Days)',
    description: 'สิทธิ์ VIP เป็นเวลา 7 วัน',
    price: 100,
    duration: 7,
    category: 'subscription',
    metadata: JSON.stringify({ icon: 'star', color: '#FFD700', badge: 'VIP' }),
  },
  {
    name: 'vip_30days',
    displayName: 'VIP Access (30 Days)',
    description: 'สิทธิ์ VIP เป็นเวลา 30 วัน',
    price: 300,
    duration: 30,
    category: 'subscription',
    metadata: JSON.stringify({ icon: 'crown', color: '#FFD700', badge: 'VIP' }),
  },
  {
    name: 'vip_365days',
    displayName: 'VIP Access (1 Year)',
    description: 'สิทธิ์ VIP เป็นเวลา 1 ปี (ประหยัด 20%)',
    price: 2880,
    duration: 365,
    category: 'subscription',
    metadata: JSON.stringify({ icon: 'trophy', color: '#FFD700', badge: 'VIP', discount: '20%' }),
  },
  
  // Pro Features
  {
    name: 'pro_analytics',
    displayName: 'Pro Analytics',
    description: 'สถิติและการวิเคราะห์ขั้นสูง',
    price: 150,
    duration: null,
    category: 'pro',
    metadata: JSON.stringify({ icon: 'chart', color: '#9C27B0' }),
  },
  {
    name: 'pro_export',
    displayName: 'Export Data',
    description: 'ส่งออกข้อมูลเป็น Excel, PDF',
    price: 100,
    duration: null,
    category: 'pro',
    metadata: JSON.stringify({ icon: 'download', color: '#00BCD4' }),
  },
  {
    name: 'pro_cloud_backup',
    displayName: 'Cloud Backup',
    description: 'สำรองข้อมูลบนคลาวด์',
    price: 200,
    duration: null,
    category: 'pro',
    metadata: JSON.stringify({ icon: 'cloud', color: '#607D8B' }),
  },
  
  // Special Features
  {
    name: 'ad_free',
    displayName: 'Ad-Free Experience',
    description: 'ใช้งานโดยไม่มีโฆษณา',
    price: 99,
    duration: null,
    category: 'special',
    metadata: JSON.stringify({ icon: 'block', color: '#F44336' }),
  },
  {
    name: 'priority_support',
    displayName: 'Priority Support',
    description: 'การสนับสนุนแบบลำดับความสำคัญ',
    price: 50,
    duration: null,
    category: 'special',
    metadata: JSON.stringify({ icon: 'headset', color: '#4CAF50' }),
  },
];

async function seed() {
  try {
    console.log('🌱 Starting database seed...');
    
    // Check if features already exist
    const existingCount = await prisma.feature.count();
    
    if (existingCount > 0) {
      console.log(`⚠️  Database already has ${existingCount} features. Skipping seed.`);
      return;
    }
    
    // Create features
    const created = await Promise.all(
      features.map(f => 
        prisma.feature.create({ data: f })
      )
    );
    
    console.log(`✅ Successfully created ${created.length} features:`);
    created.forEach(f => {
      console.log(`   - ${f.displayName} (${f.price === 0 ? 'Free' : `${f.price} ฿`})`);
    });
    
    // Create sample device for testing
    const testDevice = await prisma.device.create({
      data: {
        deviceId: 'test_device_001',
        fingerprint: 'test_fingerprint',
        balance: 1000,
        totalEarned: 1000,
      }
    });
    
    console.log(`\n✅ Created test device:`);
    console.log(`   - Device ID: ${testDevice.deviceId}`);
    console.log(`   - Balance: ${testDevice.balance} ฿`);
    
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run seed
seed()
  .then(() => {
    console.log('\n✨ Seed completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

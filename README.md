# 🔐 Auto Device Unlock System

**Device-based Feature Unlock System with Automatic Account Creation**

ระบบปลดล็อคฟีเจอร์แบบอัตโนมัติด้วย Device-based Authentication - ไม่ต้องใช้ username/password

[![GitHub](https://img.shields.io/github/license/sirisakboy/auto-device-unlock-system)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-green)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.12-blue)](https://www.prisma.io/)

---

## ✨ คุณสมบัติหลัก

- 🔑 **ไม่มีการลงทะเบียน** - ทุกอุปกรณ์ถูกระบุด้วย `deviceId` อัตโนมัติ
- 💰 **ระบบกระเป๋าเงิน** - จัดการยอดเงิน เติมเงิน ซื้อฟีเจอร์
- 🎫 **JWT Stateless Auth** - ยืนยันตัวตนด้วย token สั้นๆ ไม่มี session state
- 🔒 **Lock-free Database** - ใช้ database transaction เพื่อความถูกต้องของข้อมูล
- ⏱️ **ฟีเจอร์มีอายุ** - รองรับฟีเจอร์แบบชั่วคราวและถาวร
- 📊 **ติดตามการใช้งาน** - ประวัติการทำรายการทั้งหมด

---

## 🚀 Quick Start

### 1. ติดตั้ง Dependencies

```bash
npm install
```

### 2. ตั้งค่า Database

```bash
npm run prisma:generate
npm run prisma:migrate
npm run seed
```

### 3. รันเซิร์ฟเวอร์

```bash
# Development
npm run dev

# Production
npm run build
npm run start
```

---

## 📖 API Documentation

### Authentication Endpoints

```bash
# Register Device
POST /api/device/register

# Get Device Info (requires auth)
GET /api/device/me
Authorization: Bearer <accessToken>

# Refresh Token
POST /api/device/refresh

# Logout
POST /api/device/logout
```

### Feature Endpoints

```bash
# Get All Features
GET /api/features

# Get My Unlocked Features
GET /api/features/my

# Unlock Feature
POST /api/features/:id/unlock

# Lock Feature
POST /api/features/:id/lock
```

### Wallet Endpoints

```bash
# Get Balance
GET /api/wallet

# Top Up
POST /api/wallet/topup

# Deduct
POST /api/wallet/deduct

# Get Transactions
GET /api/wallet/transactions
```

---

## 🗄️ Database Models

### Device
- `deviceId` - รหัสอุปกรณ์ที่ไม่ซ้ำกัน
- `balance` - ยอดเงินปัจจุบัน
- `totalSpent/totalEarned` - ยอดรวมที่ใช้ไป/เติมเข้ามา

### Feature
- `name` - รหัสฟีเจอร์
- `displayName` - ชื่อแสดง
- `price` - ราคา
- `duration` - อายุการใช้งาน (วัน) - `null` = ถาวร

### DeviceFeature
- `unlockedAt` - เวลาที่ปลดล็อค
- `expiresAt` - เวลาหมดอายุ - `null` = ถาวร

### Transaction
- `type` - `CREDIT`, `DEBIT`, `REFUND`, `ADJUSTMENT`
- `balanceBefore/balanceAfter` - ยอดก่อน/หลัง

---

## 📦 โครงสร้างโปรเจค

```
auto-device-unlock-system/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.js                # Seed data
├── src/
│   ├── controllers/           # Business logic
│   ├── middleware/            # Auth middleware
│   ├── routes/                # API endpoints
│   └── utils/                 # Helper functions
├── .env                       # Environment config
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🧪 ทดสอบ API

```bash
# รัน test script
./test-api.sh

# หรือทดสอบด้วย curl
curl http://localhost:4000/
curl -X POST http://localhost:4000/api/device/register
curl http://localhost:4000/api/features
```

---

## 🔧 Commands

```bash
# Development
npm run dev              # Run development server

# Production
npm run build            # Build TypeScript
npm run start            # Run production server

# Database
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio GUI
npm run seed             # Seed database

# Testing
./test-api.sh            # Run API tests
```

---

## 🎯 ตัวอย่างการใช้งาน

### Client-side JavaScript

```javascript
const API_BASE = 'http://localhost:4000';

// Register device
async function register() {
  const res = await fetch(`${API_BASE}/api/device/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  const { data } = await res.json();
  localStorage.setItem('accessToken', data.tokens.accessToken);
  return data;
}

// Unlock feature
async function unlockFeature(featureId) {
  const token = localStorage.getItem('accessToken');
  const res = await fetch(`${API_BASE}/api/features/${featureId}/unlock`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return await res.json();
}
```

---

## 🔒 Security Best Practices

1. **JWT_SECRET** - ใช้ค่าที่ซับซ้อนและเก็บไว้ใน environment variable
2. **HTTPS** - ใช้ HTTPS ใน production
3. **Rate Limiting** - จำกัดจำนวน request
4. **Input Validation** - ตรวจสอบ input ทั้งหมด
5. **Database Transactions** - ใช้ transaction สำหรับ operations ที่สำคัญ

---

## 📚 Dependencies

- **Express** - Web framework
- **Prisma** - ORM
- **JWT** - Token authentication
- **UUID** - Generate unique IDs

---

## 📄 License

MIT

---

## 🤝 Support

หากพบปัญหาหรือต้องการคำแนะนำเพิ่มเติม สามารถสร้าง Issue ได้

---

**Created for future projects** 🚀

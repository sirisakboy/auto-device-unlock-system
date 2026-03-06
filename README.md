# 🔐 Auto Device Unlock System

ระบบปลดล็อคฟีเจอร์แบบอัตโนมัติด้วย Device-based Authentication - ไม่ต้องใช้ username/password

## ✨ คุณสมบัติหลัก

- **🔑 ไม่มีการลงทะเบียน** - ทุกอุปกรณ์ถูกระบุด้วย `deviceId` อัตโนมัติ
- **💰 ระบบกระเป๋าเงิน** - จัดการยอดเงิน เติมเงิน ซื้อฟีเจอร์
- **🎫 JWT Stateless Auth** - ยืนยันตัวตนด้วย token สั้นๆ ไม่มี session state
- **🔒 Lock-free Database** - ใช้ database transaction เพื่อความถูกต้องของข้อมูล
- **⏱️ ฟีเจอร์มีอายุ** - รองรับฟีเจอร์แบบชั่วคราวและถาวร
- **📊 ติดตามการใช้งาน** - ประวัติการทำรายการทั้งหมด

---

## 📦 โครงสร้างโปรเจค

```
auto-device-unlock-system/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── controllers/
│   │   ├── deviceController.ts    # Device operations
│   │   ├── featureController.ts   # Feature unlock operations
│   │   └── walletController.ts    # Balance operations
│   ├── middleware/
│   │   └── auth.ts            # JWT authentication
│   ├── routes/
│   │   ├── device.ts          # Device endpoints
│   │   ├── features.ts        # Feature endpoints
│   │   └── wallet.ts          # Wallet endpoints
│   ├── utils/
│   │   ├── database.ts        # Prisma client
│   │   ├── jwt.ts             # JWT utilities
│   │   └── fingerprint.ts     # Device fingerprinting
│   └── index.ts               # Main entry point
├── .env                       # Environment variables
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 การติดตั้ง

### 1. ติดตั้ง Dependencies

```bash
cd auto-device-unlock-system
npm install
```

### 2. ตั้งค่า Environment

แก้ไขไฟล์ `.env`:

```bash
# เปลี่ยน JWT_SECRET เป็นค่าที่ปลอดภัย
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars

# ตั้งค่า database (SQLite หรือ PostgreSQL)
DATABASE_URL=file:./dev.db
```

### 3. สร้าง Database

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migration (สร้าง database)
npm run prisma:migrate
```

### 4. รันเซิร์ฟเวอร์

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm run start
```

---

## 📖 API Documentation

### 🔑 Authentication Endpoints

#### Register Device
```http
POST /api/device/register
Content-Type: application/json

{
  "deviceId": "custom-device-id",  // optional
  "fingerprint": "device-fingerprint"  // optional
}
```

**Response:**
```json
{
  "success": true,
  "isNewDevice": true,
  "data": {
    "device": {
      "id": 1,
      "deviceId": "dev_abc123",
      "balance": 100
    },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "uuid-here",
      "expiresIn": "30d"
    }
  }
}
```

#### Get Device Info
```http
GET /api/device/me
Authorization: Bearer <accessToken>
```

#### Refresh Token
```http
POST /api/device/refresh
Content-Type: application/json

{
  "refreshToken": "uuid-here"
}
```

---

### 🎫 Feature Endpoints

#### Get All Features
```http
GET /api/features
```

#### Get My Unlocked Features
```http
GET /api/features/my
Authorization: Bearer <accessToken>
```

#### Unlock Feature
```http
POST /api/features/:id/unlock
Authorization: Bearer <accessToken>
```

**Response:**
```json
{
  "success": true,
  "message": "Feature unlocked successfully",
  "data": {
    "feature": {
      "id": 1,
      "name": "premium_theme",
      "displayName": "Premium Theme"
    },
    "balance": {
      "before": 100,
      "after": 50,
      "spent": 50
    },
    "unlock": {
      "unlockedAt": "2024-03-07T10:00:00Z",
      "expiresAt": null,
      "isPermanent": true
    }
  }
}
```

---

### 💰 Wallet Endpoints

#### Get Balance
```http
GET /api/wallet
Authorization: Bearer <accessToken>
```

#### Top Up
```http
POST /api/wallet/topup
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "amount": 500,
  "reference": "payment_123456"
}
```

#### Get Transactions
```http
GET /api/wallet/transactions?limit=20&offset=0&type=CREDIT
Authorization: Bearer <accessToken>
```

---

## 🗄️ Database Models

### Device
- `deviceId` - รหัสอุปกรณ์ที่ไม่ซ้ำกัน
- `balance` - ยอดเงินปัจจุบัน
- `totalSpent` - ยอดรวมที่ใช้ไป
- `totalEarned` - ยอดรวมที่เติมเข้ามา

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
- `balanceBefore` / `balanceAfter` - ยอดก่อน/หลัง

---

## 🔧 การใช้งาน

### 1. สร้างฟีเจอร์เริ่มต้น

```typescript
// ใช้ Prisma Studio
npx prisma studio

// หรือใช้ Prisma Client
import prisma from './utils/database.js';

await prisma.feature.create({
  data: {
    name: 'premium_theme',
    displayName: 'Premium Theme',
    description: 'Unlock premium themes',
    price: 50,
    category: 'theme',
  }
});

await prisma.feature.create({
  data: {
    name: 'dark_mode',
    displayName: 'Dark Mode',
    description: 'Enable dark mode',
    price: 0,  // Free feature
    category: 'display',
  }
});

await prisma.feature.create({
  data: {
    name: 'vip_7days',
    displayName: 'VIP (7 Days)',
    description: 'VIP access for 7 days',
    price: 100,
    duration: 7,  // 7 days
    category: 'subscription',
  }
});
```

### 2. ตัวอย่างการใช้งาน (Client-side)

```javascript
// 1. Register device
const registerResponse = await fetch('/api/device/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});
const { data: { tokens } } = await registerResponse.json();

// 2. Save token
localStorage.setItem('accessToken', tokens.accessToken);

// 3. Get features
const featuresResponse = await fetch('/api/features', {
  headers: { 'Authorization': `Bearer ${tokens.accessToken}` }
});
const features = await featuresResponse.json();

// 4. Unlock feature
const unlockResponse = await fetch('/api/features/1/unlock', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${tokens.accessToken}` }
});
const result = await unlockResponse.json();
```

---

## 🔒 Security Best Practices

1. **JWT Secret** - ใช้ค่าที่ซับซ้อนและเก็บไว้ใน environment variable
2. **HTTPS** - ใช้ HTTPS ใน production
3. **Rate Limiting** - จำกัดจำนวน request
4. **Input Validation** - ตรวจสอบ input ทั้งหมด
5. **Database Transactions** - ใช้ transaction สำหรับ operations ที่สำคัญ

---

## 🔄 Migration to PostgreSQL

เปลี่ยนใน `.env`:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/device_unlock?schema=public
```

จากนั้น run migration:

```bash
npm run prisma:migrate
```

---

## 📝 ตัวอย่าง Use Cases

### 1. แอปอ่านนิยาย
- Free: อ่าน 5 บทแรก
- Premium: อ่านทั้งหมด (50 บาท/เดือน)

### 2. แอปแต่งรูป
- Free: ฟิลเตอร์พื้นฐาน
- Premium: ฟิลเตอร์พิเศษ (100 บาท/ถาวร)

### 3. เกมมือถือ
- Free: เล่นปกติ
- VIP: ไอเทมพิเศษ (200 บาท/เดือน)

---

## 🛠️ Commands

```bash
# Development
npm run dev              # รัน development server

# Production
npm run build            # Build TypeScript
npm run start            # รัน production server

# Database
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio GUI
```

---

## 📚 Dependencies

- **Express** - Web framework
- **Prisma** - ORM
- **JWT** - Token authentication
- **bcrypt** - Password hashing (สำหรับ future features)
- **uuid** - Generate unique IDs

---

## 📄 License

MIT

---

## 🤝 Support

หากพบปัญหาหรือต้องการคำแนะนำเพิ่มเติม สามารถสร้าง Issue ได้

---

**Created for future projects** 🚀

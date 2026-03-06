# 🚀 Quick Start Guide

## ติดตั้งและรันใน 3 ขั้นตอน

### ขั้นตอนที่ 1: ติดตั้ง Dependencies

```bash
cd /home/boy/auto-device-unlock-system
npm install
```

### ขั้นตอนที่ 2: ตั้งค่า Database

```bash
# Generate Prisma Client
npm run prisma:generate

# สร้าง database และ migration
npm run prisma:migrate

# ใส่ข้อมูลเริ่มต้น (ฟีเจอร์ตัวอย่าง)
npm run seed
```

### ขั้นตอนที่ 3: รันเซิร์ฟเวอร์

```bash
# Development mode
npm run dev
```

เซิร์ฟเวอร์จะรันที่: **http://localhost:4000**

---

## ทดสอบ API

### 1. Register Device

```bash
curl -X POST http://localhost:4000/api/device/register \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "isNewDevice": true,
  "data": {
    "device": { "id": 1, "deviceId": "dev_xxx", "balance": 100 },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "uuid..."
    }
  }
}
```

### 2. Get Device Info

```bash
curl http://localhost:4000/api/device/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 3. Get All Features

```bash
curl http://localhost:4000/api/features
```

### 4. Unlock Feature

```bash
curl -X POST http://localhost:4000/api/features/1/unlock \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## ข้อมูลเริ่มต้น

### ฟีเจอร์ที่สร้างอัตโนมัติ:

| ชื่อ | ราคา | ประเภท |
|------|------|--------|
| Dark Mode | Free | display |
| Push Notifications | Free | general |
| Blue Premium Theme | 50 ฿ | theme |
| Dark Premium Theme | 50 ฿ | theme |
| VIP Access (7 Days) | 100 ฿ | subscription |
| VIP Access (30 Days) | 300 ฿ | subscription |
| Pro Analytics | 150 ฿ | pro |
| Ad-Free Experience | 99 ฿ | special |

### Test Device:

- **Device ID:** `test_device_001`
- **Balance:** 1000 ฿

---

## API Endpoints

### Authentication
- `POST /api/device/register` - ลงทะเบียนอุปกรณ์
- `GET /api/device/me` - ดูข้อมูลอุปกรณ์ (auth)
- `POST /api/device/refresh` - รีเฟรช token
- `POST /api/device/logout` - ออกจากระบบ (auth)

### Features
- `GET /api/features` - ดูฟีเจอร์ทั้งหมด
- `GET /api/features/my` - ดูฟีเจอร์ที่ปลดล็อคแล้ว (auth)
- `GET /api/features/:id` - ดูข้อมูลฟีเจอร์
- `POST /api/features/:id/unlock` - ปลดล็อคฟีเจอร์ (auth)
- `POST /api/features/:id/lock` - ล็อคฟีเจอร์ (auth)

### Wallet
- `GET /api/wallet` - ดูยอดเงิน (auth)
- `POST /api/wallet/topup` - เติมเงิน (auth)
- `POST /api/wallet/deduct` - หักเงิน (auth)
- `GET /api/wallet/transactions` - ดูประวัติการทำรายการ (auth)
- `POST /api/wallet/refund` - ขอเงินคืน (auth)

---

## Troubleshooting

### ❌ Error: Database not found
```bash
npm run prisma:migrate
```

### ❌ Error: Port already in use
เปลี่ยน PORT ใน `.env`:
```ini
PORT=4001
```

### ❌ Error: Module not found
```bash
npm install
npm run prisma:generate
```

---

## Next Steps

1. อ่าน [README.md](./README.md) สำหรับเอกสารครบถ้วน
2. ดูตัวอย่างการใช้งานใน `src/controllers/`
3. ปรับแต่งฟีเจอร์ใน `prisma/seed.ts`
4. เพิ่ม middleware ตามต้องการ

---

**Happy Coding!** 🎉

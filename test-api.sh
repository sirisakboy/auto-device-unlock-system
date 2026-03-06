#!/bin/bash

# ===========================================
# Auto Device Unlock System - API Test Script
# ===========================================

BASE_URL="http://localhost:4000"
ACCESS_TOKEN=""

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║         Auto Device Unlock System - API Test              ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# Test 1: Health Check
echo "📡 Test 1: Health Check"
echo "GET /"
curl -s "$BASE_URL/" | jq '.'
echo ""
echo ""

# Test 2: API Info
echo "📋 Test 2: API Info"
echo "GET /api"
curl -s "$BASE_URL/api" | jq '.'
echo ""
echo ""

# Test 3: Register Device
echo "🔑 Test 3: Register Device"
echo "POST /api/device/register"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/api/device/register" \
  -H "Content-Type: application/json" \
  -d '{}')

echo "$REGISTER_RESPONSE" | jq '.'

# Extract access token
ACCESS_TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.data.tokens.accessToken')
echo ""
echo "✅ Access Token: ${ACCESS_TOKEN:0:50}..."
echo ""
echo ""

# Test 4: Get Device Info
echo "📱 Test 4: Get Device Info"
echo "GET /api/device/me"
curl -s "$BASE_URL/api/device/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 5: Get All Features
echo "🎫 Test 5: Get All Features"
echo "GET /api/features"
curl -s "$BASE_URL/api/features" | jq '.'
echo ""
echo ""

# Test 6: Get My Unlocked Features
echo "🔓 Test 6: Get My Unlocked Features"
echo "GET /api/features/my"
curl -s "$BASE_URL/api/features/my" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 7: Get Wallet Balance
echo "💰 Test 7: Get Wallet Balance"
echo "GET /api/wallet"
curl -s "$BASE_URL/api/wallet" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 8: Unlock a Feature
echo "🔓 Test 8: Unlock Feature (Dark Premium Theme - 50 ฿)"
echo "POST /api/features/3/unlock"
curl -s -X POST "$BASE_URL/api/features/3/unlock" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 9: Get Updated Balance
echo "💰 Test 9: Get Updated Balance"
echo "GET /api/wallet"
curl -s "$BASE_URL/api/wallet" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 10: Get My Features After Unlock
echo "🎉 Test 10: Get My Features After Unlock"
echo "GET /api/features/my"
curl -s "$BASE_URL/api/features/my" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

# Test 11: Top Up Balance
echo "💵 Test 11: Top Up Balance (500 ฿)"
echo "POST /api/wallet/topup"
curl -s -X POST "$BASE_URL/api/wallet/topup" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 500, "reference": "test_topup_001"}' | jq '.'
echo ""
echo ""

# Test 12: Get Transactions
echo "📊 Test 12: Get Transaction History"
echo "GET /api/wallet/transactions"
curl -s "$BASE_URL/api/wallet/transactions" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.'
echo ""
echo ""

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                    ✅ All Tests Done                      ║"
echo "╚═══════════════════════════════════════════════════════════╝"

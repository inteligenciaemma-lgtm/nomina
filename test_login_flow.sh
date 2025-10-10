#!/bin/bash

# Test script to verify complete functionality of nomina.agentesia.cloud
# Testing login flow and dashboard functionality

echo "=== Testing Complete Login Flow and Dashboard Functionality ==="
echo

# Test variables
BASE_URL="https://nomina.agentesia.cloud"
EMAIL="admin@nomina.com"
PASSWORD="admin123"

echo "1. Testing login endpoint..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

echo "Login Response: $LOGIN_RESPONSE"
echo

# Extract access token
ACCESS_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
REFRESH_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"refreshToken":"[^"]*"' | cut -d'"' -f4)

echo "Access Token: ${ACCESS_TOKEN:0:50}..."
echo "Refresh Token: ${REFRESH_TOKEN:0:50}..."
echo

# Test different API endpoints
echo "2. Testing various API endpoints..."
echo

echo "Testing /api/empleados..."
curl -s "$BASE_URL/api/empleados" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | head -c 200
echo
echo

echo "Testing /api/configuracion-legal..."
curl -s "$BASE_URL/api/configuracion-legal" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | head -c 200
echo
echo

echo "Testing /api/auth/me..."
curl -s "$BASE_URL/api/auth/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | head -c 200
echo
echo

echo "Testing /api/auth/refresh..."
curl -s -X POST "$BASE_URL/api/auth/refresh" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | head -c 200
echo
echo

echo "3. Testing frontend access..."
curl -s -I "$BASE_URL/" | head -5
echo

echo "4. Testing direct backend health check from within container..."
echo "Backend should be accessible via Traefik now"
echo

echo "=== Test Complete ==="
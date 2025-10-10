#!/bin/bash

echo "Testing authentication flow..."

# Test 1: Login API
echo "1. Testing login API..."
LOGIN_RESPONSE=$(curl -s -X POST https://nomina.agentesia.cloud/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jelozanof@gmail.com","password":"Emma#9396"}')

echo "Login response: $LOGIN_RESPONSE"

# Extract access token
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
USER_NAME=$(echo $LOGIN_RESPONSE | jq -r '.user.nombre')
USER_ROLE=$(echo $LOGIN_RESPONSE | jq -r '.user.role')

echo "Access token: ${ACCESS_TOKEN:0:20}..."
echo "User name: $USER_NAME"
echo "User role: $USER_ROLE"

# Test 2: Access dashboard with token
echo "2. Testing dashboard access with token..."
DASHBOARD_RESPONSE=$(curl -s -X GET https://nomina.agentesia.cloud/api/auth/profile \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "Dashboard response: $DASHBOARD_RESPONSE"

echo "Authentication flow test completed!"
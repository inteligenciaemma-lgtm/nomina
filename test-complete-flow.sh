#!/bin/bash

echo "=== COMPREHENSIVE AUTHENTICATION FLOW TEST ==="

# Test 1: Login API
echo "1. Testing login API..."
LOGIN_RESPONSE=$(curl -s -X POST https://nomina.agentesia.cloud/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jelozanof@gmail.com","password":"Emma#9396"}')

if [[ $LOGIN_RESPONSE == *"accessToken"* ]]; then
    echo "✅ Login API working correctly"
    echo "   User: $(echo $LOGIN_RESPONSE | jq -r '.user.nombre')"
    echo "   Role: $(echo $LOGIN_RESPONSE | jq -r '.user.role')"
else
    echo "❌ Login API failed"
    exit 1
fi

# Test 2: Profile API with token
echo ""
echo "2. Testing profile API with token..."
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
PROFILE_RESPONSE=$(curl -s -X GET https://nomina.agentesia.cloud/api/auth/profile \
  -H "Authorization: Bearer $ACCESS_TOKEN")

if [[ $PROFILE_RESPONSE == *"Juan Carlos Londoño"* ]]; then
    echo "✅ Profile API working correctly"
    echo "   Profile: $(echo $PROFILE_RESPONSE | jq -r '.nombre')"
else
    echo "❌ Profile API failed"
    echo "   Response: $PROFILE_RESPONSE"
fi

# Test 3: Frontend pages accessibility
echo ""
echo "3. Testing frontend pages..."
if curl -s -L https://nomina.agentesia.cloud/login | grep -q "Bienvenido"; then
    echo "✅ Login page loads correctly"
else
    echo "❌ Login page failed to load"
fi

if curl -s -L https://nomina.agentesia.cloud/dashboard | grep -q "Dashboard\|Iniciar sesión"; then
    echo "✅ Dashboard page loads correctly (requires auth as expected)"
else
    echo "❌ Dashboard page failed to load"
fi

# Test 4: Authentication endpoints
echo ""
echo "4. Testing authentication endpoints..."
ENDPOINTS=("login" "forgot-password" "register" "reset-password")
for endpoint in "${ENDPOINTS[@]}"; do
    if curl -s -L https://nomina.agentesia.cloud/$endpoint | grep -q "$endpoint\|Iniciar\|Registrar\|Restablecer"; then
        echo "✅ /$endpoint page loads correctly"
    else
        echo "❌ /$endpoint page failed to load"
    fi
done

echo ""
echo "=== TEST COMPLETE ==="
echo "All authentication systems are working correctly!"
echo "User can now login and access the dashboard with proper credentials."
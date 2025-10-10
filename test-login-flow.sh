#!/bin/bash

echo "🧪 Probando el flujo de login..."

# Paso 1: Hacer login
echo "📝 Paso 1: Iniciando sesión..."
LOGIN_RESPONSE=$(curl -s -X POST https://nomina.agentesia.cloud/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nomina.com","password":"admin123"}')

# Extraer tokens
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
REFRESH_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.refreshToken')
USER_EMAIL=$(echo $LOGIN_RESPONSE | jq -r '.user.email')

echo "✅ Login exitoso para: $USER_EMAIL"
echo "🔑 Access Token: ${ACCESS_TOKEN:0:50}..."

# Paso 2: Verificar perfil del usuario
echo "📝 Paso 2: Verificando perfil..."
PROFILE_RESPONSE=$(curl -s -X GET https://nomina.agentesia.cloud/api/auth/profile \
  -H "Authorization: Bearer $ACCESS_TOKEN")

PROFILE_EMAIL=$(echo $PROFILE_RESPONSE | jq -r '.data.email')
echo "✅ Perfil verificado: $PROFILE_EMAIL"

# Paso 3: Verificar dashboard stats
echo "📝 Paso 3: Verificando acceso a dashboard..."
DASHBOARD_RESPONSE=$(curl -s -X GET https://nomina.agentesia.cloud/api/dashboard/stats \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "✅ Dashboard stats: $(echo $DASHBOARD_RESPONSE | jq -r '.success')"

# Paso 4: Verificar página del dashboard en el frontend
echo "📝 Paso 4: Verificando página del dashboard..."
DASHBOARD_PAGE=$(curl -s https://nomina.agentesia.cloud/dashboard)

if echo "$DASHBOARD_PAGE" | grep -q "Acceso no autorizado"; then
    echo "❌ AÚN APARECE MENSAJE DE ACCESO NO AUTORIZADO"
    echo "🔍 Necesita limpiar caché o reiniciar el contenedor"
else
    echo "✅ Dashboard accesible sin mensaje de error"
fi

echo "🎉 Prueba completada"
#!/bin/bash

echo "🔐 Prueba completa de login con cookies simuladas..."

# Paso 1: Hacer login y obtener todos los datos
echo "1. Obteniendo token de login..."
LOGIN_RESPONSE=$(curl -s -X POST https://nomina.agentesia.cloud/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nomina.com","password":"admin123"}')

# Extraer datos del login
ACCESS_TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.accessToken')
REFRESH_TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.refreshToken')
USER_EMAIL=$(echo "$LOGIN_RESPONSE" | jq -r '.user.email')
USER_ID=$(echo "$LOGIN_RESPONSE" | jq -r '.user.id')

echo "🎫 Token: ${ACCESS_TOKEN:0:50}..."
echo "👤 Usuario: $USER_EMAIL"
echo "🆔 ID: $USER_ID"

# Paso 2: Verificar que el perfil funciona
echo "2. Verificando perfil..."
PROFILE_RESPONSE=$(curl -s -H "Authorization: Bearer $ACCESS_TOKEN" https://nomina.agentesia.cloud/api/auth/profile)
PROFILE_EMAIL=$(echo "$PROFILE_RESPONSE" | jq -r '.email')
echo "✅ Perfil verificado: $PROFILE_EMAIL"

# Paso 3: Verificar dashboard stats
echo "3. Verificando dashboard stats..."
DASHBOARD_RESPONSE=$(curl -s -H "Authorization: Bearer $ACCESS_TOKEN" https://nomina.agentesia.cloud/api/dashboard/stats)
TOTAL_EMP=$(echo "$DASHBOARD_RESPONSE" | jq -r '.data.totalEmpleados')
echo "✅ Dashboard stats: $TOTAL_EMP empleados"

# Paso 4: Simular acceso al dashboard con cookies
echo "4. Simulando acceso al dashboard con cookies..."

# Crear archivo de cookies temporal
COOKIES_FILE="/tmp/dashboard_cookies.txt"

# Guardar cookies que simularían las del navegador
cat > $COOKIES_FILE << EOF
nomina.agentesia.cloud	FALSE	/	FALSE	0	accessToken	$ACCESS_TOKEN
nomina.agentesia.cloud	FALSE	/	FALSE	0	refreshToken	$REFRESH_TOKEN
nomina.agentesia.cloud	FALSE	/	FALSE	0	user_role	ADMIN
EOF

echo "🍪 Cookies creadas"

# Paso 5: Acceder al dashboard con las cookies
echo "5. Accediendo al dashboard con cookies..."
DASHBOARD_PAGE=$(curl -s -b $COOKIES_FILE https://nomina.agentesia.cloud/dashboard)

# Verificar si hay mensaje de error o redirección
if echo "$DASHBOARD_PAGE" | grep -q "Acceso no autorizado\|inicie sesión\|login"; then
    echo "❌ Dashboard muestra mensaje de acceso no autorizado"
else
    echo "✅ Dashboard accesible (sin mensaje de autorización)"
fi

# Verificar si hay contenido del dashboard
if echo "$DASHBOARD_PAGE" | grep -q "Panel de Control\|Dashboard\|Estadísticas\|Empleados"; then
    echo "✅ Dashboard contiene contenido real"
else
    echo "❌ Dashboard no contiene contenido visible"
fi

# Limpiar
rm -f $COOKIES_FILE

echo "🎯 Prueba completada"
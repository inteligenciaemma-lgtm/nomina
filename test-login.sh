#!/bin/bash

echo "=== Sistema Nómina AgentesIA Cloud - Test de Login ==="
echo ""

# Test backend health
echo "1. Verificando salud del backend..."
HEALTH=$(curl -s https://nomina.agentesia.cloud/health)
if [[ $HEALTH == *"ok"* ]]; then
    echo "✅ Backend está saludable"
else
    echo "❌ Backend no responde correctamente"
    exit 1
fi

# Test frontend
echo ""
echo "2. Verificando frontend..."
FRONTEND=$(curl -s -o /dev/null -w "%{http_code}" http://nomina.agentesia.cloud:3002)
if [[ $FRONTEND == "200" ]]; then
    echo "✅ Frontend está accesible en http://nomina.agentesia.cloud:3002"
else
    echo "❌ Frontend no responde"
    exit 1
fi

# Test login
echo ""
echo "3. Probando login con usuario admin..."
LOGIN_RESPONSE=$(curl -s -X POST https://nomina.agentesia.cloud/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@nomina.com","password":"admin123"}')

if [[ $LOGIN_RESPONSE == *"accessToken"* ]]; then
    echo "✅ Login exitoso"
    TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

    # Test dashboard data
    echo ""
    echo "4. Probando acceso a datos del dashboard..."
    STATS=$(curl -s -X GET https://nomina.agentesia.cloud/api/empleados/stats \
        -H "Authorization: Bearer $TOKEN")
    echo "✅ Estadísticas de empleados: $STATS"

    NOMINA_STATS=$(curl -s -X GET https://nomina.agentesia.cloud/api/nominas/stats \
        -H "Authorization: Bearer $TOKEN")
    echo "✅ Estadísticas de nómina: $NOMINA_STATS"

else
    echo "❌ Login fallido"
    echo "Respuesta: $LOGIN_RESPONSE"
    exit 1
fi

echo ""
echo "=== 🎉 SISTEMA FUNCIONANDO CORRECTAMENTE ==="
echo ""
echo "📱 Acceso al sistema:"
echo "   Frontend: http://nomina.agentesia.cloud:3002"
echo "   Login: http://nomina.agentesia.cloud:3002/login"
echo ""
echo "🔑 Usuarios de demo:"
echo "   Admin: admin@nomina.com / admin123"
echo "   Contador: liquidar@nomina.com / liquidar123"
echo "   RH: formulador@nomina.com / formulador123"
echo ""
echo "📊 API Backend (HTTPS):"
echo "   Base: https://nomina.agentesia.cloud/api"
echo "   Health: https://nomina.agentesia.cloud/health"
// Script para corregir el problema de autenticación del frontend
(function() {
    console.log('🔧 Aplicando fix de autenticación...');

    // Función para configurar las cookies correctamente
    function setupAuthCookies() {
        // Verificar si ya hay token en localStorage
        const token = localStorage.getItem('access_token');
        if (token) {
            console.log('✅ Token encontrado en localStorage, configurando cookies...');

            // Configurar ambas cookies para compatibilidad
            document.cookie = `accessToken=${token}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;
            document.cookie = `auth_token=${token}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;

            // Disparar evento para que el AuthProvider se actualice
            window.dispatchEvent(new Event('storage'));
        }
    }

    // Función para interceptar y corregir el login
    function interceptLogin() {
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
            const [url, options] = args;

            if (url.includes('/auth/login') && options?.method === 'POST') {
                return originalFetch.apply(this, args).then(response => {
                    return response.json().then(data => {
                        console.log('🔐 Login interceptado, configurando cookies...');

                        if (data.accessToken) {
                            // Guardar en localStorage
                            localStorage.setItem('access_token', data.accessToken);
                            localStorage.setItem('refresh_token', data.refreshToken);

                            // Configurar cookies compatibles
                            document.cookie = `accessToken=${data.accessToken}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;
                            document.cookie = `auth_token=${data.accessToken}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;
                            document.cookie = `refreshToken=${data.refreshToken}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;
                            document.cookie = `user_role=${data.user?.role || 'USER'}; path=/; domain=nomina.agentesia.cloud; max-age=604800`;

                            console.log('✅ Cookies configuradas correctamente');
                        }

                        return new Response(JSON.stringify(data), {
                            status: response.status,
                            headers: response.headers
                        });
                    });
                });
            }

            return originalFetch.apply(this, args);
        };
    }

    // Ejecutar correcciones
    setupAuthCookies();
    interceptLogin();

    // Verificar periódicamente
    setInterval(setupAuthCookies, 5000);

    console.log('✅ Fix de autenticación aplicado');
})();
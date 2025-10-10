const fetch = require('node-fetch');

async function testLogin() {
  console.log('🧪 Testeando login con cookies...');

  const response = await fetch('https://nomina.agentesia.cloud/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: 'admin@nomina.com',
      password: 'admin123'
    })
  });

  console.log('Status:', response.status);
  console.log('Headers:', response.headers.raw());

  const cookies = response.headers.get('set-cookie');
  console.log('Cookies recibidas:', cookies);

  const data = await response.json();
  console.log('Response:', JSON.stringify(data, null, 2));
}

testLogin().catch(console.error);
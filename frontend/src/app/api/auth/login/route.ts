import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // Conectar con el backend real
    const backendResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (backendResponse.ok) {
      const data = await backendResponse.json();

      // Establecer cookies en la respuesta HTTP
      const response = NextResponse.json(data);

      // Configurar cookies seguras para HTTPS
      const isSecure = process.env.NODE_ENV === 'production';

      response.cookies.set('token', data.data?.token || data.token, {
        path: '/',
        maxAge: 604800,
        secure: isSecure,
        sameSite: isSecure ? 'strict' : 'lax',
        httpOnly: false // Permitir acceso desde JavaScript
      });

      response.cookies.set('user', JSON.stringify(data.data?.user || data.user), {
        path: '/',
        maxAge: 604800,
        secure: isSecure,
        sameSite: isSecure ? 'strict' : 'lax',
        httpOnly: false // Permitir acceso desde JavaScript
      });

      return response;
    } else {
      const errorData = await backendResponse.json();
      return NextResponse.json(
        { message: errorData.message || 'Credenciales inválidas' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Login error:', error);

    // Para demo, permitir credenciales predefinidas
    const { email, password } = await request.json();

    if (email === 'admin@nomina.com' && password === 'admin123') {
      const response = NextResponse.json({
        success: true,
        data: {
          token: 'demo-token-' + Date.now(),
          user: {
            id: 'demo-user',
            email: 'admin@nomina.com',
            name: 'Administrador',
            role: 'ADMIN'
          }
        }
      });

      // Establecer cookies para demo
      const isSecure = process.env.NODE_ENV === 'production';
      response.cookies.set('token', 'demo-token-' + Date.now(), {
        path: '/',
        maxAge: 604800,
        secure: isSecure,
        sameSite: isSecure ? 'strict' : 'lax',
        httpOnly: false // Permitir acceso desde JavaScript
      });

      response.cookies.set('user', JSON.stringify({
        id: 'demo-user',
        email: 'admin@nomina.com',
        name: 'Administrador',
        role: 'ADMIN'
      }), {
        path: '/',
        maxAge: 604800,
        secure: isSecure,
        sameSite: isSecure ? 'strict' : 'lax',
        httpOnly: false // Permitir acceso desde JavaScript
      });

      return response;
    }

    return NextResponse.json(
      { message: 'Error de conexión con el servidor' },
      { status: 500 }
    );
  }
}
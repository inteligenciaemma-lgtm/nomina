// Middleware completamente desactivado para permitir acceso al dashboard
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [] // Desactivado completamente
};
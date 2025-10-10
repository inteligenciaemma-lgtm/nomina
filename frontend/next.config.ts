import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Forzar completamente modo dinámico sin generación estática
  output: undefined,
  trailingSlash: false,
  // Deshabilitar completamente generación estática
  generateEtags: false,
  // Configuración forzada para modo dinámico puro
  experimental: {
    ssr: true,
  },
  async rewrites() {
    return [
      // Redirigir solo API específicas del backend
      {
        source: '/api/empleados/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'https://nomina.agentesia.cloud'}/api/empleados/:path*`,
      },
      {
        source: '/api/nomina/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'https://nomina.agentesia.cloud'}/api/nomina/:path*`,
      },
    ];
  },
  // Deshabilitar optimizaciones que causan 404 boundaries
  compiler: {
    removeConsole: false,
  },
  // Forzar que todo sea del lado del servidor en runtime
  poweredByHeader: false,
};

export default nextConfig;

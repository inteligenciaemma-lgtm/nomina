'use client';

import { ReactNode } from 'react';

export const dynamic = 'force-dynamic';

export default function SimpleDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-64 bg-white shadow-lg fixed h-full">
        <div className="p-4">
          <h1 className="text-xl font-bold">Nómina IA - Simple</h1>
        </div>
        <nav className="p-4">
          <a href="/dashboard" className="block py-2">Dashboard</a>
          <a href="/dashboard/empleados" className="block py-2">Empleados</a>
          <a href="/dashboard/nomina" className="block py-2">Nómina</a>
        </nav>
      </div>

      <div className="ml-64">
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
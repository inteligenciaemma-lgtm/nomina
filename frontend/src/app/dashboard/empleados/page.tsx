'use client';

import { useState, useEffect } from 'react';

// Forzar SSR para evitar errores de build estático
export const dynamic = 'force-dynamic';

interface Empleado {
  id: string;
  identificacion: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  salarioBase: string;
  fechaIngreso: string;
  eps: string;
  afp: string;
  ccf: string;
  activo: boolean;
}

export default function EmpleadosPage() {
  const [empleados, setEmpleados] = useState<Empleado[]>([
    {
      id: '1',
      identificacion: '123456789',
      nombres: 'Juan',
      apellidos: 'Pérez García',
      cargo: 'Desarrollador Senior',
      salarioBase: '5500000',
      fechaIngreso: '2024-01-15',
      eps: 'SURA',
      afp: 'Protección',
      ccf: 'Almacenes Éxito',
      activo: true
    },
    {
      id: '2',
      identificacion: '987654321',
      nombres: 'María',
      apellidos: 'Rodríguez López',
      cargo: 'Contadora',
      salarioBase: '4200000',
      fechaIngreso: '2024-02-01',
      eps: 'Sanitas',
      afp: 'Colfondos',
      ccf: 'Falabella',
      activo: true
    },
    {
      id: '3',
      identificacion: '456789123',
      nombres: 'Carlos',
      apellidos: 'Martínez Díaz',
      cargo: 'Diseñador UX/UI',
      salarioBase: '4800000',
      fechaIngreso: '2024-03-10',
      eps: 'Nueva EPS',
      afp: 'Porvenir',
      ccf: 'Cafam',
      activo: true
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const empleadosFiltrados = empleados.filter(emp =>
    `${emp.nombres} ${emp.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.cargo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.identificacion.includes(searchTerm)
  );

  const formatearMoneda = (valor: string) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(parseInt(valor));
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString('es-CO');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Gestión de Empleados</h1>
          <p className="text-blue-200">Administra la información de todos los empleados</p>
        </div>
        <button className="professional-button px-6 py-3 rounded-lg flex items-center space-x-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Nuevo Empleado</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stats-card p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-blue-100">Total Empleados</p>
              <p className="text-3xl font-bold text-white">{empleados.length}</p>
            </div>
          </div>
        </div>

        <div className="stats-card p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-green-600/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-green-100">Activos</p>
              <p className="text-3xl font-bold text-white">{empleados.filter(e => e.activo).length}</p>
            </div>
          </div>
        </div>

        <div className="stats-card p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500/20 to-red-600/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-red-100">Inactivos</p>
              <p className="text-3xl font-bold text-white">{empleados.filter(e => !e.activo).length}</p>
            </div>
          </div>
        </div>

        <div className="stats-card p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-purple-100">Promedio Salarial</p>
              <p className="text-3xl font-bold text-white">
                ${empleados.length > 0
                  ? (empleados.reduce((sum, emp) => sum + parseInt(emp.salarioBase), 0) / empleados.length / 1000000).toFixed(1)
                  : 0}M
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="stats-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Buscar por nombre, cargo o identificación..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="professional-input w-full pl-10 pr-3 py-3 rounded-lg"
            />
          </div>
          <div className="flex space-x-3">
            <button className="professional-button px-6 py-3 rounded-lg flex items-center space-x-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Exportar</span>
            </button>
            <button className="professional-button px-6 py-3 rounded-lg flex items-center space-x-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span>Importar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="stats-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-blue-200/30">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Empleado
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Identificación
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Cargo
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Salario
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Fecha Ingreso
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100/20">
              {empleadosFiltrados.map((empleado) => (
                <tr key={empleado.id} className="hover:bg-white/10 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {empleado.nombres} {empleado.apellidos}
                      </div>
                      <div className="text-sm text-blue-200">
                        {empleado.eps} • {empleado.afp}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                    {empleado.identificacion}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                    {empleado.cargo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-100">
                    {formatearMoneda(empleado.salarioBase)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                    {formatearFecha(empleado.fechaIngreso)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      empleado.activo
                        ? 'bg-green-400/30 text-green-100 border border-green-400/40'
                        : 'bg-red-400/30 text-red-100 border border-red-400/40'
                    }`}>
                      {empleado.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button className="professional-button px-3 py-1 text-sm rounded">
                        Editar
                      </button>
                      <button className="px-3 py-1 text-sm rounded bg-red-500/20 text-red-100 hover:bg-red-500/30 border border-red-400/30 transition-colors">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
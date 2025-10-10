'use client';

import { useState, useEffect } from 'react';

// Forzar SSR para evitar errores de build estático
export const dynamic = 'force-dynamic';

interface Empleado {
  id: string;
  nombre: string;
  email: string;
  cargo: string;
  salario: number;
  estado: 'activo' | 'inactivo';
  fechaContrato: string;
}

interface NominaProcesada {
  id: string;
  periodo: string;
  totalEmpleados: number;
  totalPagado: number;
  fechaProceso: string;
  estado: 'procesada' | 'pendiente' | 'error';
}

export default function DashboardPage() {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [nominasProcesadas, setNominasProcesadas] = useState<NominaProcesada[]>([]);
  const [loading, setLoading] = useState(true);
  const [estadisticas, setEstadisticas] = useState({
    totalEmpleados: 0,
    nominasProcesadas: 0,
    totalPagado: 0,
    nominasPendientes: 0
  });

  useEffect(() => {
    // Cargar datos reales de las APIs del backend
    const cargarDatosReales = async () => {
      try {
        // Obtener token del localStorage o cookie
        const token = localStorage.getItem('token') ||
                     document.cookie.split('; ').find(row => row.startsWith('token='))?.split('=')[1];

        if (!token) {
          throw new Error('No se encontró token de autenticación');
        }

        // Cargar estadísticas del dashboard
        const statsResponse = await fetch('/api/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!statsResponse.ok) {
          throw new Error('Error cargando estadísticas');
        }

        const statsData = await statsResponse.json();

        // Cargar empleados reales
        const empleadosResponse = await fetch('/api/empleados', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        let empleadosData: Empleado[] = [];
        if (empleadosResponse.ok) {
          const empleadosBackend = await empleadosResponse.json();
          empleadosData = empleadosBackend.data.map((emp: {
            id: string;
            nombres: string;
            apellidos: string;
            cargo: string;
            salarioBase: string;
            activo: boolean;
            fechaIngreso: string;
          }) => ({
            id: emp.id,
            nombre: `${emp.nombres} ${emp.apellidos}`,
            email: `${emp.nombres.toLowerCase().replace(' ', '.')}.${emp.apellidos.toLowerCase().replace(' ', '.')}@nomina.com`,
            cargo: emp.cargo,
            salario: parseInt(emp.salarioBase),
            estado: emp.activo ? 'activo' : 'inactivo',
            fechaContrato: emp.fechaIngreso
          }));
        }

        // Crear nóminas simuladas basadas en los datos reales de estadísticas
        const nominasSimuladas: NominaProcesada[] = [];
        const meses = ['Octubre 2025', 'Septiembre 2025', 'Agosto 2025', 'Julio 2025', 'Junio 2025'];

        for (let i = 0; i < meses.length; i++) {
          nominasSimuladas.push({
            id: (i + 1).toString(),
            periodo: meses[i],
            totalEmpleados: statsData.data.empleadosActivos || 5,
            totalPagado: Math.floor((statsData.data.totalNomina || 41865000) / meses.length),
            fechaProceso: new Date(2025, 9 - i, 5).toISOString(),
            estado: i < (statsData.data.nominasProcesadas || 15) % 5 ? 'procesada' : 'pendiente'
          });
        }

        setEmpleados(empleadosData);
        setNominasProcesadas(nominasSimuladas);

        setEstadisticas({
          totalEmpleados: statsData.data.totalEmpleados || 0,
          nominasProcesadas: statsData.data.nominasProcesadas || 0,
          totalPagado: statsData.data.totalNomina || 0,
          nominasPendientes: statsData.data.nominasPendientes || 0
        });

      } catch (error) {
        console.error('Error cargando datos reales:', error);
        // En caso de error, mostrar valores por defecto
        setEstadisticas({
          totalEmpleados: 0,
          nominasProcesadas: 0,
          totalPagado: 0,
          nominasPendientes: 0
        });
      } finally {
        setLoading(false);
      }
    };

    cargarDatosReales();
  }, []);

  const formatearMoneda = (valor: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(valor);
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Panel de Control</h1>
          <p className="text-gray-600">Resumen general del sistema de nómina</p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Exportar Reporte</span>
          </button>
        </div>
      </div>

      {/* KPIs Cards - Diseño Azul y Blanco Profesional */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Empleados</p>
              <p className="text-2xl font-bold text-gray-900">{estadisticas.totalEmpleados}</p>
              <div className="flex items-center mt-1">
                <svg className="w-4 h-4 text-green-500 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span className="text-xs text-green-600">100% activos</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Nóminas Procesadas</p>
              <p className="text-2xl font-bold text-gray-900">{estadisticas.nominasProcesadas}</p>
              <div className="flex items-center mt-1">
                <svg className="w-4 h-4 text-green-500 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span className="text-xs text-green-600">Al día</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Pagado</p>
              <p className="text-2xl font-bold text-gray-900">${(estadisticas.totalPagado / 1000000).toFixed(1)}M</p>
              <div className="flex items-center mt-1">
                <svg className="w-4 h-4 text-blue-500 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                </svg>
                <span className="text-xs text-blue-600">+12% vs mes anterior</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="p-3 bg-orange-100 rounded-lg">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pendientes</p>
              <p className="text-2xl font-bold text-gray-900">{estadisticas.nominasPendientes}</p>
              <div className="flex items-center mt-1">
                <svg className="w-4 h-4 text-yellow-500 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span className="text-xs text-yellow-600">Por procesar</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid de contenido principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Empleados Activos - Tarjeta azul principal */}
        <div className="lg:col-span-2 bg-gradient-to-br from-blue-50 to-white rounded-xl shadow-sm border border-blue-200 overflow-hidden">
          <div className="p-6 border-b border-blue-100">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-blue-900">Empleados Activos</h3>
              <span className="text-sm text-blue-600 font-medium">{empleados.length} totales</span>
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {empleados.slice(0, 4).map((empleado) => (
                <div key={empleado.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-blue-100 hover:border-blue-300 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-sm">
                        {empleado.nombre.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{empleado.nombre}</p>
                      <p className="text-xs text-gray-500">{empleado.cargo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-blue-600">{formatearMoneda(empleado.salario)}</p>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      empleado.estado === 'activo'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {empleado.estado}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 text-center">
              <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                Ver todos los empleados →
              </button>
            </div>
          </div>
        </div>

        {/* Actividades Recientes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Actividades Recientes</h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Nómina procesada</p>
                  <p className="text-xs text-gray-500">Octubre 2025 - Hace 2 horas</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Nuevo empleado</p>
                  <p className="text-xs text-gray-500">Ana María González - Hace 1 día</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v1a3 3 0 003 3h0a3 3 0 003-3v-1m3-10V4a2 2 0 00-2-2H8a2 2 0 00-2 2v3m3 10h6" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Reporte generado</p>
                  <p className="text-xs text-gray-500">Reporte mensual - Hace 3 días</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sección de Acciones Rápidas */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Acciones Rápidas</h3>
          <p className="text-blue-100 text-sm">Gestiona tu nómina de forma eficiente</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex flex-col items-center p-4 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition-colors">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span className="text-sm font-medium">Nueva Nómina</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition-colors">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            <span className="text-sm font-medium">Agregar Empleado</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition-colors">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v1a3 3 0 003 3h0a3 3 0 003-3v-1m3-10V4a2 2 0 00-2-2H8a2 2 0 00-2 2v3m3 10h6" />
            </svg>
            <span className="text-sm font-medium">Generar Reporte</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition-colors">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-sm font-medium">Configuración</span>
          </button>
        </div>
      </div>
    </div>
  );
}
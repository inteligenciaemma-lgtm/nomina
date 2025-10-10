/**
 * Worker para procesar trabajos en background
 * Actualmente mantiene el servicio activo para futuras implementaciones
 */

console.log('🏗️ Worker iniciado - Esperando trabajos en background...');

// Mantener el worker corriendo
process.on('SIGINT', () => {
  console.log('🛑 Worker detenido por SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('🛑 Worker detenido por SIGTERM');
  process.exit(0);
});

// Evitar que el proceso termine
setInterval(() => {
  console.log('Worker activo - esperando trabajos...');
}, 60000); // Log cada minuto

export {};
// Configuración global para tests
import 'jest';

// Mock de winston para evitar logs en tests
jest.mock('winston', () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  })),
  format: {
    combine: jest.fn(),
    timestamp: jest.fn(),
    errors: jest.fn(),
    json: jest.fn(),
  },
  transports: {
    Console: jest.fn(),
    File: jest.fn(),
  },
}));

// Configuración de timeouts globales
jest.setTimeout(10000);

// Test mínimo para que Jest no falle el setup
describe('Setup de Tests', () => {
  it('debe configurar el entorno de pruebas', () => {
    expect(true).toBe(true);
  });
});

// Limpiar mocks después de cada test
afterEach(() => {
  jest.clearAllMocks();
});
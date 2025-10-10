"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var express_1 = __importDefault(require("express"));
var cors_1 = __importDefault(require("cors"));
var jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
var client_1 = require("@prisma/client");
var dotenv_1 = __importDefault(require("dotenv"));
var dashboard_1 = require("./routes/dashboard");
var empleados_fixed_1 = require("./routes/empleados-fixed");
// Configurar variables de entorno
var env = process.env.NODE_ENV || 'development';
console.log("Loading environment for: ".concat(env));
dotenv_1.default.config({ path: ".env.".concat(env) });
var app = (0, express_1.default)();
var PORT = process.env.PORT || 8080;
var prisma = new client_1.PrismaClient();
var empleadosController = new empleados_fixed_1.EmpleadosController();
// API routes with /api prefix
var apiRouter = express_1.default.Router();
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Use API routes with /api prefix
app.use('/api', apiRouter);
// JWT Secret
var JWT_SECRET = process.env.JWT_SECRET || 'nomina-agentesia-cloud-production-jwt-secret-key-2025';
// Health check
app.get('/health', function (req, res) {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});
// Middleware de autenticación
var authenticate = function (req, res, next) {
    var _a;
    var token = (_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.replace('Bearer ', '');
    if (!token) {
        return res.status(401).json({ success: false, error: 'Token no proporcionado' });
    }
    try {
        var decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch (error) {
        return res.status(401).json({ success: false, error: 'Token inválido' });
    }
};
// Login endpoint
apiRouter.post('/auth/login', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, email, password, user, accessToken, refreshToken, error_1;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 3, , 4]);
                _a = req.body, email = _a.email, password = _a.password;
                if (!email || !password) {
                    return [2 /*return*/, res.status(400).json({ error: 'Email y contraseña son requeridos' })];
                }
                return [4 /*yield*/, prisma.usuario.findUnique({
                        where: { email: email }
                    })];
            case 1:
                user = _b.sent();
                if (!user || !user.activo) {
                    return [2 /*return*/, res.status(401).json({ error: 'Credenciales inválidas' })];
                }
                accessToken = jsonwebtoken_1.default.sign({
                    userId: user.id,
                    email: user.email,
                    role: user.role
                }, JWT_SECRET, { expiresIn: '15m' });
                refreshToken = jsonwebtoken_1.default.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
                // Update last access
                return [4 /*yield*/, prisma.usuario.update({
                        where: { id: user.id },
                        data: { ultimoAcceso: new Date() }
                    })];
            case 2:
                // Update last access
                _b.sent();
                res.json({
                    user: {
                        id: user.id,
                        email: user.email,
                        nombre: user.nombre,
                        role: user.role,
                        activo: user.activo,
                        ultimoAcceso: user.ultimoAcceso || new Date(),
                        createdAt: user.created_at,
                        updatedAt: user.updated_at
                    },
                    accessToken: accessToken,
                    refreshToken: refreshToken,
                    expiresIn: 900
                });
                return [3 /*break*/, 4];
            case 3:
                error_1 = _b.sent();
                console.error('Login error:', error_1);
                res.status(500).json({ error: 'Error interno del servidor' });
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
// Profile endpoint
apiRouter.get('/auth/profile', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var authHeader, token, decoded, user, error_2, error_3;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 5, , 6]);
                authHeader = req.headers.authorization;
                if (!authHeader || !authHeader.startsWith('Bearer ')) {
                    return [2 /*return*/, res.status(401).json({ error: 'Token no proporcionado' })];
                }
                token = authHeader.substring(7);
                _a.label = 1;
            case 1:
                _a.trys.push([1, 3, , 4]);
                decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
                return [4 /*yield*/, prisma.usuario.findUnique({
                        where: { id: decoded.userId }
                    })];
            case 2:
                user = _a.sent();
                if (!user || !user.activo) {
                    return [2 /*return*/, res.status(401).json({ error: 'Usuario no encontrado' })];
                }
                res.json({
                    id: user.id,
                    email: user.email,
                    nombre: user.nombre,
                    role: user.role,
                    activo: user.activo,
                    ultimoAcceso: user.ultimoAcceso,
                    createdAt: user.created_at,
                    updatedAt: user.updated_at
                });
                return [3 /*break*/, 4];
            case 3:
                error_2 = _a.sent();
                return [2 /*return*/, res.status(401).json({ error: 'Token inválido' })];
            case 4: return [3 /*break*/, 6];
            case 5:
                error_3 = _a.sent();
                console.error('Profile error:', error_3);
                res.status(500).json({ error: 'Error interno del servidor' });
                return [3 /*break*/, 6];
            case 6: return [2 /*return*/];
        }
    });
}); });
// Verify endpoint
apiRouter.get('/auth/verify', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var authHeader, token;
    return __generator(this, function (_a) {
        try {
            authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return [2 /*return*/, res.status(401).json({ error: 'Token no proporcionado' })];
            }
            token = authHeader.substring(7);
            try {
                jsonwebtoken_1.default.verify(token, JWT_SECRET);
                res.json({ valid: true });
            }
            catch (error) {
                return [2 /*return*/, res.status(401).json({ error: 'Token inválido' })];
            }
        }
        catch (error) {
            console.error('Verify error:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
        return [2 /*return*/];
    });
}); });
// Logout endpoint
apiRouter.post('/auth/logout', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var authHeader;
    return __generator(this, function (_a) {
        try {
            authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                // In a real app, you might want to blacklist the token
                console.log('User logged out');
            }
            res.json({ success: true });
        }
        catch (error) {
            console.error('Logout error:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
        return [2 /*return*/];
    });
}); });
// Dashboard endpoints (protegidas)
apiRouter.get('/dashboard/stats', authenticate, dashboard_1.getDashboardStats);
apiRouter.get('/dashboard/activity', authenticate, dashboard_1.getRecentActivity);
apiRouter.get('/dashboard/status', authenticate, dashboard_1.getSystemStatus);
// Stats endpoints
apiRouter.get('/empleados/stats', empleadosController.obtenerEstadisticas.bind(empleadosController));
// Configuración legal
apiRouter.get('/configuracion-legal', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var config, error_4;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, prisma.configuracionLegal.findMany({
                        orderBy: { ano: 'desc' }
                    })];
            case 1:
                config = _a.sent();
                res.json({
                    success: true,
                    data: config,
                    total: config.length
                });
                return [3 /*break*/, 3];
            case 2:
                error_4 = _a.sent();
                res.status(500).json({
                    success: false,
                    error: 'Error al obtener configuración legal',
                    details: error_4 instanceof Error ? error_4.message : 'Error desconocido'
                });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Crear período de nómina
apiRouter.post('/nomina/periodos', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, ano, mes, _b, tipo, periodoExistente, fechaInicio, fechaFin, fechaPago, nuevoPeriodo, error_5;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 3, , 4]);
                _a = req.body, ano = _a.ano, mes = _a.mes, _b = _a.tipo, tipo = _b === void 0 ? 'MENSUAL' : _b;
                return [4 /*yield*/, prisma.periodoNomina.findFirst({
                        where: { ano: ano, mes: mes, tipo: tipo }
                    })];
            case 1:
                periodoExistente = _c.sent();
                if (periodoExistente) {
                    res.status(400).json({
                        success: false,
                        error: 'El período ya existe'
                    });
                    return [2 /*return*/];
                }
                fechaInicio = new Date(ano, mes - 1, 1);
                fechaFin = new Date(ano, mes, 0);
                fechaPago = new Date(ano, mes, 0);
                return [4 /*yield*/, prisma.periodoNomina.create({
                        data: {
                            ano: ano,
                            mes: mes,
                            tipo: tipo,
                            fechaInicio: fechaInicio,
                            fechaFin: fechaFin,
                            fechaPago: fechaPago,
                            estado: 'BORRADOR'
                        }
                    })];
            case 2:
                nuevoPeriodo = _c.sent();
                res.json({
                    success: true,
                    data: nuevoPeriodo,
                    message: 'Período creado exitosamente'
                });
                return [3 /*break*/, 4];
            case 3:
                error_5 = _c.sent();
                res.status(500).json({
                    success: false,
                    error: 'Error al crear período',
                    details: error_5 instanceof Error ? error_5.message : 'Error desconocido'
                });
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
// Obtener períodos de nómina
apiRouter.get('/nomina/periodos', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var periodos, error_6;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, prisma.periodoNomina.findMany({
                        orderBy: { created_at: 'desc' }
                    })];
            case 1:
                periodos = _a.sent();
                res.json({
                    success: true,
                    data: periodos,
                    total: periodos.length
                });
                return [3 /*break*/, 3];
            case 2:
                error_6 = _a.sent();
                res.status(500).json({
                    success: false,
                    error: 'Error al obtener períodos',
                    details: error_6 instanceof Error ? error_6.message : 'Error desconocido'
                });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Reportes de nómina
apiRouter.get('/reportes/nomina', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, periodoId, empleadoId, where, liquidaciones, error_7;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 2, , 3]);
                _a = req.query, periodoId = _a.periodoId, empleadoId = _a.empleadoId;
                where = {};
                if (periodoId)
                    where.periodoId = periodoId;
                if (empleadoId)
                    where.empleadoId = empleadoId;
                return [4 /*yield*/, prisma.liquidacionNomina.findMany({
                        where: where,
                        include: {
                            empleado: true,
                            periodo: true
                        },
                        orderBy: { created_at: 'desc' }
                    })];
            case 1:
                liquidaciones = _b.sent();
                res.json({
                    success: true,
                    data: liquidaciones,
                    total: liquidaciones.length
                });
                return [3 /*break*/, 3];
            case 2:
                error_7 = _b.sent();
                res.status(500).json({
                    success: false,
                    error: 'Error al generar reporte de nómina',
                    details: error_7 instanceof Error ? error_7.message : 'Error desconocido'
                });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
apiRouter.get('/nominas/stats', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var nominas, pendientes, procesadas, totalMensual, error_8;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 3, , 4]);
                return [4 /*yield*/, prisma.liquidacionNomina.findMany({
                        where: { estado: 'PROCESADO' },
                        include: {
                            periodo: true
                        }
                    })];
            case 1:
                nominas = _a.sent();
                return [4 /*yield*/, prisma.liquidacionNomina.count({
                        where: { estado: 'BORRADOR' }
                    })];
            case 2:
                pendientes = _a.sent();
                procesadas = nominas.length;
                totalMensual = nominas.reduce(function (sum, nomina) { return sum + Number(nomina.netoAPagar); }, 0);
                res.json({
                    pendientes: pendientes,
                    procesadas: procesadas,
                    totalMensual: totalMensual,
                    ultimoProceso: nominas.length > 0 ? nominas[0].updated_at : null
                });
                return [3 /*break*/, 4];
            case 3:
                error_8 = _a.sent();
                console.error('Nominas stats error:', error_8);
                res.status(500).json({ error: 'Error al obtener estadísticas' });
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
// Seed demo users and employees
apiRouter.post('/auth/seed', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var demoUsers, _i, demoUsers_1, userData, demoEmpleados, _a, demoEmpleados_1, empleadoData, error_9;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 9, , 10]);
                demoUsers = [
                    {
                        email: 'admin@nomina.com',
                        password: 'admin123',
                        nombre: 'Administrador',
                        role: client_1.Role.ADMIN
                    },
                    {
                        email: 'liquidar@nomina.com',
                        password: 'liquidar123',
                        nombre: 'Liquidador',
                        role: client_1.Role.CONTADOR
                    },
                    {
                        email: 'formulador@nomina.com',
                        password: 'formulador123',
                        nombre: 'Formulador',
                        role: client_1.Role.RH
                    }
                ];
                _i = 0, demoUsers_1 = demoUsers;
                _b.label = 1;
            case 1:
                if (!(_i < demoUsers_1.length)) return [3 /*break*/, 4];
                userData = demoUsers_1[_i];
                return [4 /*yield*/, prisma.usuario.upsert({
                        where: { email: userData.email },
                        update: userData,
                        create: userData
                    })];
            case 2:
                _b.sent();
                _b.label = 3;
            case 3:
                _i++;
                return [3 /*break*/, 1];
            case 4:
                demoEmpleados = [
                    {
                        identificacion: '123456789',
                        tipoIdentificacion: 'CC',
                        nombres: 'Juan Carlos',
                        apellidos: 'Pérez Gómez',
                        fechaNacimiento: new Date('1985-03-15'),
                        fechaIngreso: new Date('2023-01-15'),
                        cargo: 'Desarrollador Senior',
                        salarioBase: 4500000,
                        tipoContrato: 'INDEFINIDO',
                        centroCosto: 'TI',
                        eps: 'SURA',
                        afp: 'Porvenir',
                        ccf: 'FENALCO',
                        nivelRiesgoARL: 3,
                        activo: true
                    },
                    {
                        identificacion: '987654321',
                        tipoIdentificacion: 'CC',
                        nombres: 'María Fernanda',
                        apellidos: 'Rodríguez López',
                        fechaNacimiento: new Date('1990-07-20'),
                        fechaIngreso: new Date('2023-02-01'),
                        cargo: 'Diseñadora UX/UI',
                        salarioBase: 3800000,
                        tipoContrato: 'INDEFINIDO',
                        centroCosto: 'TI',
                        eps: 'SURA',
                        afp: 'Colpensiones',
                        ccf: 'FENALCO',
                        nivelRiesgoARL: 2,
                        activo: true
                    },
                    {
                        identificacion: '456789123',
                        tipoIdentificacion: 'CC',
                        nombres: 'Pedro Luis',
                        apellidos: 'Martínez Torres',
                        fechaNacimiento: new Date('1988-11-10'),
                        fechaIngreso: new Date('2023-03-15'),
                        cargo: 'Contador',
                        salarioBase: 4200000,
                        tipoContrato: 'INDEFINIDO',
                        centroCosto: 'CONTABILIDAD',
                        eps: 'SURA',
                        afp: 'Porvenir',
                        ccf: 'FENALCO',
                        nivelRiesgoARL: 1,
                        activo: true
                    }
                ];
                _a = 0, demoEmpleados_1 = demoEmpleados;
                _b.label = 5;
            case 5:
                if (!(_a < demoEmpleados_1.length)) return [3 /*break*/, 8];
                empleadoData = demoEmpleados_1[_a];
                return [4 /*yield*/, prisma.empleado.upsert({
                        where: { identificacion: empleadoData.identificacion },
                        update: empleadoData,
                        create: empleadoData
                    })];
            case 6:
                _b.sent();
                _b.label = 7;
            case 7:
                _a++;
                return [3 /*break*/, 5];
            case 8:
                res.json({ success: true, message: 'Usuarios y empleados de demo creados' });
                return [3 /*break*/, 10];
            case 9:
                error_9 = _b.sent();
                console.error('Seed error:', error_9);
                res.status(500).json({ error: 'Error al crear usuarios de demo' });
                return [3 /*break*/, 10];
            case 10: return [2 /*return*/];
        }
    });
}); });
// CRUD routes for empleados (protegidas)
apiRouter.get('/empleados', authenticate, empleadosController.obtenerEmpleados.bind(empleadosController));
apiRouter.get('/empleados/:id', authenticate, empleadosController.obtenerEmpleado.bind(empleadosController));
apiRouter.post('/empleados', authenticate, empleadosController.crearEmpleado.bind(empleadosController));
apiRouter.put('/empleados/:id', authenticate, empleadosController.actualizarEmpleado.bind(empleadosController));
apiRouter.delete('/empleados/:id', authenticate, empleadosController.eliminarEmpleado.bind(empleadosController));
apiRouter.get('/nomina/liquidaciones', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var liquidaciones, error_10;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, prisma.liquidacionNomina.findMany({
                        include: {
                            empleado: true,
                            periodo: true
                        },
                        orderBy: { created_at: 'desc' }
                    })];
            case 1:
                liquidaciones = _a.sent();
                res.json(liquidaciones);
                return [3 /*break*/, 3];
            case 2:
                error_10 = _a.sent();
                console.error('Error fetching liquidaciones:', error_10);
                res.status(500).json({ error: 'Error al obtener liquidaciones' });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
// Start server
var startServer = function () { return __awaiter(void 0, void 0, void 0, function () {
    var response, error_11, error_12;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 6, , 7]);
                return [4 /*yield*/, prisma.$connect()];
            case 1:
                _a.sent();
                console.log('Database connected successfully');
                _a.label = 2;
            case 2:
                _a.trys.push([2, 4, , 5]);
                return [4 /*yield*/, fetch("http://localhost:".concat(PORT, "/api/auth/seed"), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' }
                    })];
            case 3:
                response = _a.sent();
                console.log('Demo users seeded');
                return [3 /*break*/, 5];
            case 4:
                error_11 = _a.sent();
                console.log('Demo users already exist or seeding failed');
                return [3 /*break*/, 5];
            case 5:
                app.listen(PORT, function () {
                    console.log("\uD83D\uDE80 Servidor corriendo en puerto ".concat(PORT));
                    console.log("\uD83D\uDD17 Health check: http://localhost:".concat(PORT, "/health"));
                    console.log("\uD83D\uDCCA API endpoints: http://localhost:".concat(PORT, "/api"));
                    console.log('');
                    console.log('🏛️  Sistema Nómina Colombia AI - Backend');
                    console.log('🤖 Agentes de IA: Habilitados');
                    console.log('🏦 Base de datos: Prisma + PostgreSQL');
                    console.log('🔒 Seguridad: JWT, CORS habilitado');
                });
                return [3 /*break*/, 7];
            case 6:
                error_12 = _a.sent();
                console.error('Failed to start server:', error_12);
                process.exit(1);
                return [3 /*break*/, 7];
            case 7: return [2 /*return*/];
        }
    });
}); };
startServer();

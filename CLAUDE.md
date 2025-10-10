# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
Siempre usamos TRAEFIK
No estar cambaindo de nodos
Siempre hacer los cambios del host al contenedor
Siempre eliminar caché

## Project Overview

This is a sophisticated Colombian payroll system that leverages AI agents to automate salary calculations, overtime, commissions, social benefits, and compliance with Colombian labor legislation. The project uses a monorepo structure with separate backend (Node.js/Express) and frontend (Next.js) applications.

## Development Commands

### Root Level (Monorepo)
```bash
npm run dev              # Start both frontend and backend concurrently
npm run build            # Build both projects
npm run test             # Run all tests (backend and frontend)
npm run lint             # Lint both projects
npm run setup            # Install all dependencies for all projects
```

### Backend Commands
```bash
cd backend && npm run dev            # Development with tsx watch (auto-reloads)
cd backend && npm run build          # Build TypeScript to dist/
cd backend && npm start              # Start production server
cd backend && npm test               # Run Jest tests
cd backend && npm run test:watch     # Run tests in watch mode
cd backend && npm run test:coverage  # Run tests with coverage report
cd backend && npm run lint           # Lint TypeScript files
cd backend && npm run lint:fix       # Lint and auto-fix issues
cd backend && npm run prisma:studio  # Open Prisma database GUI
cd backend && npm run prisma:seed    # Seed database with real Colombian payroll data
cd backend && npm run prisma:migrate # Run database migrations
cd backend && npm run prisma:generate# Generate Prisma client
cd backend && npm run db:reset       # Reset database (destructive)
```

### Frontend Commands
```bash
cd frontend && npm run dev            # Development server with Turbopack
cd frontend && npm run build          # Production build with Turbopack
cd frontend && npm start              # Start production server on port 3003
cd frontend && npm run lint           # ESLint check
```

### Docker Commands
```bash
docker-compose up -d                 # Start all services
docker-compose down                   # Stop all services
docker-compose logs -f backend        # Monitor backend logs
docker-compose logs -f frontend       # Monitor frontend logs
docker-compose exec backend bash      # Access backend container
docker-compose exec database psql -U nomina_user -d nomina_colombia  # Access PostgreSQL
docker-compose -f docker-compose.prod.yml up -d  # Production deployment
docker-compose -f docker-compose.prod.yml down    # Stop production services
```

## Architecture Overview

### Backend (Node.js + TypeScript + Express)
- **Port**: 3001 (development), varies in production
- **Database**: PostgreSQL 15 with Prisma ORM
- **Cache**: Redis 7 for sessions and caching
- **Authentication**: JWT with refresh tokens and RBAC
- **Background Jobs**: Bull Queue for async processing
- **AI Agents**: 6 specialized agents using LangChain and OpenAI GPT-4

### Frontend (Next.js 15 + React 19)
- **Framework**: Next.js with App Router
- **Port**: 3000 (development), 3003 (production)
- **Styling**: Tailwind CSS 4
- **State Management**: Zustand
- **Forms**: React Hook Form with Zod validation
- **Components**: Radix UI primitives

## Key Directories

### Backend Structure
- `src/agents/` - AI agents for payroll calculations
- `src/controllers/` - API controllers
- `src/middleware/` - Authentication, validation, error handling
- `src/routes/` - API endpoints organized by feature
- `src/types/` - TypeScript type definitions
- `src/utils/` - Utility functions
- `prisma/` - Database schema and migrations
- `tests/` - Unit and integration tests

### Frontend Structure
- `src/app/` - Next.js App Router pages
- `src/components/` - Reusable React components
- `src/lib/` - Utilities and API clients
- `src/store/` - Zustand state management

### Agent Workflow Architecture
The system implements a master-servant pattern with **MotorNomina** orchestrating 6 specialized agents through the `AgenteCalculo` base class:

1. **AgenteSalarioBase** - Calculates base salary and transport aid with legal compliance checks
2. **AgenteHorasExtras** - Computes overtime (diurnal 25%, nocturnal 35%, Sunday 75%, holiday 100%)
3. **AgenteComisiones** - Handles variable commissions and bonuses
4. **AgentePrestaciones** - Calculates severance pay, interest on severance, vacation premiums
5. **AgenteSeguridadSocial** - Computes EPS (8.5%), Pension (12-16%), ARL (0.522-6.888%)
6. **AgenteRetenciones** - Manages withholding tax using DIAN progressive UVT tables

## Agent Implementation Details

Each agent extends the `AgenteCalculo` base class and implements:
- Structured logging with Winston for audit trails
- Data validation with required field checking
- Performance metrics and error handling
- Legal compliance validation using Colombian labor law references
- Zone-based salary adjustments (ZONA_1: 1.10, ZONA_2: 1.05, ZONA_3: 1.00, ZONA_4: 0.95)
- Integration with external AI services (OpenAI GPT-4, LangChain)

### Core Architecture Files
- **MotorNomina.ts**: Central orchestration engine that coordinates all agents
- **AgenteCalculo.ts**: Base class providing common functionality for all agents
- **Types**: Comprehensive type definitions in `src/types/nomina.types.ts`

## Database Schema

Key tables in PostgreSQL:
- `ConfiguracionLegal` - Current year legal parameters (SMLV, UVT, etc.)
- `Empleado` - Employee master data with contract details
- `PeriodoNomina` - Payroll periods management
- `LiquidacionNomina` - Payroll calculation results
- `Usuario` - User management with RBAC roles

## Critical Configuration

### Environment Variables
```bash
# Database
DATABASE_URL=postgresql://nomina_user:password@localhost:5432/nomina_colombia
REDIS_URL=redis://:password@localhost:6379

# AI Services
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
LANGCHAIN_API_KEY=your_langchain_key

# JWT
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret

# File Upload
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_PATH=./uploads

# Production
NODE_ENV=production
DOMAIN=api.nomina.agentesia.cloud
PROTOCOL=https
```

## Legal Compliance

The system uses official 2024-2025 Colombian labor data:
- **SMLV 2025**: $1.461.500 COP + $200.000 transport aid
- **Social Security**: Official percentages for EPS (8.5%), Pension (12-16%), ARL (0.522-6.888%)
- **Parafiscal Taxes**: SENA (2%), ICBF (3%), CCF (4%)
- **Withholding Tax**: DIAN official progressive tables

## Authentication & Security

- **RBAC Roles**: ADMIN, CONTADOR, RH, EMPLEADO
- **JWT**: Access tokens (15 min) + refresh tokens (7 days)
- **Security**: CORS, rate limiting, helmet headers, bcrypt password hashing
- **Environment**: All secrets stored in environment variables

## Development Practices

- **TypeScript**: Strict type checking across entire codebase
- **Testing**: Jest for unit tests, Supertest for API integration tests
- **Code Quality**: ESLint with TypeScript rules
- **Database**: Prisma migrations for schema changes
- **API Documentation**: Inline JSDoc comments

## Production Deployment

The project is containerized with Docker:

### Docker Configuration
- **Orchestration**: Docker Compose with separate files for dev/test/prod
- **Network**: Custom Docker networks (`dokploy-network`, `nomina-prod-network`)
- **Reverse Proxy**: Traefik with automatic SSL (Let's Encrypt)
- **Health Checks**: Custom health endpoints for all services
- **Resource Limits**:
  - PostgreSQL: 1G-2G memory
  - Redis: 256M-512M memory
  - Backend: 512M-1G memory
  - Frontend: 256M-512M memory

### Production Ports
- Frontend: 3000 (Docker internal), 3003 (external)
- Backend: 3001 (dev), 8080 (Docker production), 3001 (production)
- PostgreSQL: 5432, Redis: 6379
- Nginx: 8082 (HTTP), 8443 (HTTPS) - production reverse proxy

### SSL & Security
- Automatic HTTPS with certificate resolver
- Docker network isolation
- Persistent volumes for uploads, logs, and database data

### Production Notes
- **Worker Service**: Background job processor for Bull Queue
- **Health Endpoints**: `/health` for all services
- **Logging**: Winston with structured JSON logs
- **Backups**: Automated database backups to `/backups` volume

## Environment Configuration

Required environment variables in `.env`:
- **Database**: `DATABASE_URL`, `REDIS_URL`, `DB_PASSWORD`
- **AI Services**: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `LANGCHAIN_API_KEY`
- **File Upload**: `MAX_FILE_SIZE=10485760` (10MB), `UPLOAD_PATH`
- **Email**: SMTP configuration for notifications
- **JWT**: `JWT_SECRET`, `JWT_REFRESH_SECRET`
- **Production**: `NODE_ENV`, `DOMAIN`, `PROTOCOL`

## Important Notes

- **Node.js**: Requires >=18.0.0, npm >=9.0.0
- The backend runs on port 3001 in development
- The frontend runs on port 3000 in development, 3003 in production
- Database seeds include real Colombian legal parameters
- AI agents require OpenAI API key for functionality
- All calculations comply with Colombian labor law (Código Sustantivo del Trabajo)
- Database backups are stored in `/backups` volume
- File uploads are configured with 10MB size limit
- **Traefik**: Always use Traefik for reverse proxy (see top of file)
- **Node Consistency**: Don't switch between development environments
- **Cache Management**: Always clear cache when making changes
- **Container Sync**: Always sync changes from host to container

## File Structure

### Backend Key Files
- `src/MotorNomina.ts` - Central payroll calculation engine
- `src/agents/` - Specialized AI agents for payroll calculations
- `src/controllers/` - API controllers for HTTP endpoints
- `src/middleware/` - Authentication, validation, and error handling
- `src/routes/` - API route definitions
- `src/types/` - TypeScript type definitions
- `src/utils/` - Utility functions and formulas
- `prisma/schema.prisma` - Database schema definition
- `prisma/seed.ts` - Database seeding with Colombian legal data

### Frontend Key Files
- `src/app/` - Next.js App Router pages and layouts
- `src/components/` - Reusable React components
- `src/lib/` - API clients and utilities
- `src/store/` - Zustand state management
- `src/middleware.ts` - Next.js middleware for authentication

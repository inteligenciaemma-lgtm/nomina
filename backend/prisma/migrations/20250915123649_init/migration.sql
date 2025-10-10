-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'CONTADOR', 'RH', 'EMPLEADO');

-- CreateTable
CREATE TABLE "ConfiguracionLegal" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "smlv" DECIMAL(12,2) NOT NULL,
    "auxilioTransporte" DECIMAL(12,2) NOT NULL,
    "uvt" DECIMAL(12,2) NOT NULL,
    "vigente" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracionLegal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Empleado" (
    "id" TEXT NOT NULL,
    "identificacion" TEXT NOT NULL,
    "tipoIdentificacion" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fechaNacimiento" TIMESTAMP(3) NOT NULL,
    "fechaIngreso" TIMESTAMP(3) NOT NULL,
    "cargo" TEXT NOT NULL,
    "salarioBase" DECIMAL(12,2) NOT NULL,
    "tipoContrato" TEXT NOT NULL,
    "centroCosto" TEXT NOT NULL,
    "eps" TEXT NOT NULL,
    "afp" TEXT NOT NULL,
    "ccf" TEXT NOT NULL,
    "nivelRiesgoARL" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empleado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeriodoNomina" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'MENSUAL',
    "fechaInicio" TIMESTAMP(3) NOT NULL,
    "fechaFin" TIMESTAMP(3) NOT NULL,
    "fechaPago" TIMESTAMP(3) NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'BORRADOR',
    "totalDevengado" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalDeducciones" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalNeto" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeriodoNomina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LiquidacionNomina" (
    "id" TEXT NOT NULL,
    "empleadoId" TEXT NOT NULL,
    "periodoId" TEXT NOT NULL,
    "salarioBase" DECIMAL(12,2) NOT NULL,
    "diasTrabajados" INTEGER NOT NULL DEFAULT 30,
    "totalDevengado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalDeducciones" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "netoAPagar" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "costoTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'BORRADOR',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LiquidacionNomina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EMPLEADO',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimoAcceso" TIMESTAMP(3),
    "refreshToken" TEXT,
    "refreshTokenExpira" TIMESTAMP(3),
    "intentosFallidos" INTEGER NOT NULL DEFAULT 0,
    "bloqueadoHasta" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracionLegal_ano_key" ON "ConfiguracionLegal"("ano");

-- CreateIndex
CREATE UNIQUE INDEX "Empleado_identificacion_key" ON "Empleado"("identificacion");

-- CreateIndex
CREATE UNIQUE INDEX "PeriodoNomina_ano_mes_tipo_key" ON "PeriodoNomina"("ano", "mes", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "LiquidacionNomina_empleadoId_periodoId_key" ON "LiquidacionNomina"("empleadoId", "periodoId");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- AddForeignKey
ALTER TABLE "LiquidacionNomina" ADD CONSTRAINT "LiquidacionNomina_empleadoId_fkey" FOREIGN KEY ("empleadoId") REFERENCES "Empleado"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiquidacionNomina" ADD CONSTRAINT "LiquidacionNomina_periodoId_fkey" FOREIGN KEY ("periodoId") REFERENCES "PeriodoNomina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

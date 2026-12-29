import { PrismaClient } from "@prisma/client";

// Una sola instancia de Prisma en desarrollo (el hot reload de Next
// crearía una conexión nueva en cada recarga y agotaría el pool).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

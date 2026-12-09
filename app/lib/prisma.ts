import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  attendancePrisma?: PrismaClient;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL must be configured to validate sessions.");
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

function hasAttendanceModels(client: PrismaClient) {
  return (
    "student" in client &&
    "attendanceDay" in client &&
    "attendanceRecord" in client
  );
}

export function getPrisma() {
  const client = globalForPrisma.attendancePrisma;

  if (!client || !hasAttendanceModels(client)) {
    const newClient = createPrismaClient();
    globalForPrisma.attendancePrisma = newClient;
    return newClient;
  }

  return client;
}

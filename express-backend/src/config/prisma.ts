import { Prisma, PrismaClient } from "../../prisma/generated/client/client";
import { PrismaPg } from '@prisma/adapter-pg';

import { withAccelerate } from '@prisma/extension-accelerate';

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set")
}

export const prisma = new PrismaClient({
  // accelerateUrl: process.env.DATABASE_URL as string,
  adapter : new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  }),
  omit: {
    user: { password: true, createdAt: true, updatedAt: true, },
    ride: { createdAt: true, updatedAt: true, }
  },
});
// ============================================================================
// PRISMA SERVICE — wraps PrismaClient so Nest can inject it everywhere.
// ============================================================================
// WHY this file exists:
//   * Prisma is just a normal class. To use it inside Nest's DI system we
//     extend PrismaClient and decorate the class with @Injectable().
//   * Anywhere in the app we now do:  constructor(private prisma: PrismaService) {}
// ============================================================================
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    // Prisma v7 requires an adapter for Postgres. We connect via a pg Pool.
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  // Nest lifecycle hook: called once when the module starts.
  async onModuleInit() {
    await this.$connect();
  }

  // Nest lifecycle hook: ensures we close the DB connection on shutdown.
  async onModuleDestroy() {
    await this.$disconnect();
  }
}

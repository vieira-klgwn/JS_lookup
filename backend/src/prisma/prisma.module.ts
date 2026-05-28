// ============================================================================
// PRISMA MODULE — declared @Global() so we only register it ONCE in AppModule.
// ============================================================================
// Without @Global() every feature module would have to import PrismaModule.
// With @Global() we just import it once in AppModule and PrismaService is
// available everywhere. This keeps every feature module short and simple.
// ============================================================================
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}

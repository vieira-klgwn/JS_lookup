// ============================================================================
// MAIN.TS — the entry point of the Nest backend.
// ============================================================================
// Things we configure here:
//   * Helmet                  basic HTTP security headers
//   * CORS                    let the Next.js frontend (3005) call us (3000)
//   * Global ValidationPipe   makes class-validator decorators actually fire
//   * Global Exception Filter consistent JSON error shape
//   * Passport.initialize()   wires Passport into Express
//   * Swagger UI at /api/docs visit it to TEST endpoints in your browser
// ============================================================================
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import passport from 'passport';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: false });

  // Security headers
  app.use(helmet());

  // Allow the Next.js frontend to call us
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3005',
    credentials: true,
  });

  // Validation — runs class-validator decorators on every incoming DTO.
  //   whitelist: strip any field not in the DTO
  //   forbidNonWhitelisted: reject if an unknown field is sent
  //   transform: cast types (e.g. string "5" -> number 5 if the DTO says number)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global error formatter (see all-exceptions.filter.ts)
  app.useGlobalFilters(new AllExceptionsFilter());

  // Passport
  app.use(passport.initialize());

  // Swagger UI at /api/docs --------------------------------------------
  const config = new DocumentBuilder()
    .setTitle('Exam Template API')
    .setDescription('Beginner-friendly NestJS + Prisma + JWT template')
    .setVersion('1.0')
    .addBearerAuth() // shows a "Authorize" button in Swagger UI
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`\nAPI ready on http://localhost:${port}`);
  console.log(`Swagger    on http://localhost:${port}/api/docs\n`);
}
bootstrap();

// ============================================================================
// APP MODULE — the ROOT module. Add every feature module here.
// ============================================================================
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { ProductModule } from './product/product.module';
import { PostModule } from './post/post.module';
import { CategoryModule } from './category/category.module';
import { ReportsModule } from './reports/reports.module';
import { MailModule } from './mail/mail.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),  // makes process.env available everywhere
    PrismaModule,                              // @Global() — DB everywhere
    MailModule,                                // global mail sender
    AuthModule,
    UserModule,
    ProductModule,
    PostModule,
    CategoryModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

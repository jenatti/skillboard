import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { OrgsModule } from './orgs/orgs.module';
import { PlatformModule } from './platform/platform.module';

@Module({
  imports: [PrismaModule, AuthModule, OrgsModule, PlatformModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}

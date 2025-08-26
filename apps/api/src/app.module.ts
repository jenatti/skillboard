import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { OrgsModule } from './orgs/orgs.module';
import { PlatformModule } from './platform/platform.module';
import { SkillsModule } from './skills/skills.module';
import { TrainingGoalsModule } from './training-goals/training-goals.module';
import { CertificationsModule } from './certifications/certifications.module';

@Module({
  imports: [PrismaModule, AuthModule, OrgsModule, PlatformModule, SkillsModule, TrainingGoalsModule, CertificationsModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}

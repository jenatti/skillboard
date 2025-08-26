import { Module } from '@nestjs/common';
import { TrainingGoalsController, UserGoalsController } from './training-goals.controller';
import { TrainingGoalsService } from './training-goals.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TrainingGoalsController, UserGoalsController],
  providers: [TrainingGoalsService],
  exports: [TrainingGoalsService],
})
export class TrainingGoalsModule {}

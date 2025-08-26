import { Module } from '@nestjs/common';
import { PlatformOrgsController } from './platform.orgs.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [PlatformOrgsController],
  providers: [PrismaService],
})
export class PlatformModule {}

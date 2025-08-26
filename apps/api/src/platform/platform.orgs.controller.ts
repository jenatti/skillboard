import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Platform } from '../auth/decorators/platform.decorator';
import { PlatformGuard } from '../auth/guards/platform.guard';
import { PrismaService } from '../prisma/prisma.service';

class CreateOrgDto {
  name!: string;
}

@Controller('platform/orgs')
@UseGuards(JwtAuthGuard, PlatformGuard)
export class PlatformOrgsController {
  constructor(private prisma: PrismaService) {}

  @Post()
  @Platform('SUPERUSER')
  async createOrg(@Body() dto: CreateOrgDto) {
    const name = (dto?.name || '').trim();
    if (!name) return { ok: false, message: 'Name required' };
    
    const org = await this.prisma.organization.create({ data: { name } });
    return { ok: true, org };
  }
}

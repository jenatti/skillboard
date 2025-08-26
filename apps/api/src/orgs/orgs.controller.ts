import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/guards/session.guard';
import { OrgsService } from './orgs.service';

@Controller('orgs')
@UseGuards(SessionGuard)
export class OrgsController {
  constructor(private readonly orgsService: OrgsService) {}

  @Get()
  async list(@Req() req: any) {
    // req.user comes from SessionGuard and has { userId }
    const userId = req.user.userId;
    
    // Get the full user object with platformRole
    const user = await this.orgsService['prisma'].user.findUnique({
      where: { id: userId },
      select: { id: true, platformRole: true }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return this.orgsService.listOrgs(user);
  }
}

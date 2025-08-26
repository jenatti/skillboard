import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { PrismaModule } from '../prisma/prisma.module'
import { InvitesController } from './invites.controller'
import { MembersController } from './members.controller'
import { OrgsController } from './orgs.controller'
import { OrgsService } from './orgs.service'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [PrismaModule, AuthModule, JwtModule.register({})],
  controllers: [InvitesController, MembersController, OrgsController],
  providers: [OrgsService],
  exports: [OrgsService],
})
export class OrgsModule {}



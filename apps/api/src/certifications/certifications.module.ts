import { Module } from '@nestjs/common';
import { CertificationsController, CertificationApprovalController, OrgCertificationsController } from './certifications.controller';
import { CertificationsService } from './certifications.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CertificationsController, CertificationApprovalController, OrgCertificationsController],
  providers: [CertificationsService],
  exports: [CertificationsService],
})
export class CertificationsModule {}

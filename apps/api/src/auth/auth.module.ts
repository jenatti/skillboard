import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { RefreshStrategy } from './refresh.strategy';
import { PasswordService } from './crypto/password.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { PrismaModule } from '../prisma/prisma.module';
import { EmailService } from './email/email.service';
import { OneTimeTokenProvider } from './providers/one-time-token.provider';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.register({})
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, RefreshStrategy, PasswordService, JwtAuthProvider, EmailService, OneTimeTokenProvider],
  exports: [AuthService, EmailService],
})
export class AuthModule {}



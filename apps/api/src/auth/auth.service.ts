import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { PasswordService } from './crypto/password.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwt: JwtAuthProvider,
  ) {}

  async register(body: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new UnauthorizedException('Email already registered');
    }
    const passwordHash = body.password ? await this.passwordService.hashPassword(body.password) : null;
    const user = await this.prisma.user.create({ data: { email: body.email, passwordHash } });
    // TODO(saas-foundry): send welcome email
    const { accessToken, refreshToken } = await this.jwt.issueTokens(user.id);
    return { accessToken, refreshToken, setCookie: true };
  }

  async login(body: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await this.passwordService.verifyPassword(body.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const { accessToken, refreshToken } = await this.jwt.issueTokens(user.id);
    return { accessToken, refreshToken, setCookie: true };
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException('Missing token');
    const userId = await this.jwt.verifyAndRotateRefreshToken(refreshToken);
    const accessToken = await this.jwt.issueAccessToken(userId);
    const newRefresh = await this.jwt.issueRefreshToken(userId);
    return { accessToken, refreshToken: newRefresh, setCookie: true };
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    await this.prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
    return user;
  }
}



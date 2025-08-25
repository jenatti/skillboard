import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { env } from '@sf/config';
import { PrismaService } from '../../prisma/prisma.service';
import crypto from 'node:crypto';

@Injectable()
export class JwtAuthProvider {
  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async issueTokens(userId: string): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = await this.issueAccessToken(userId);
    const refreshToken = await this.issueRefreshToken(userId);
    return { accessToken, refreshToken };
  }

  async issueAccessToken(userId: string): Promise<string> {
    return await this.jwt.signAsync(
      { sub: userId },
      { secret: env.JWT_ACCESS_SECRET, expiresIn: env.JWT_ACCESS_TTL_SEC },
    );
  }

  async issueRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_SEC * 1000);
    await this.prisma.refreshToken.create({ data: { userId, token, expiresAt } });
    return token;
  }

  async verifyAndRotateRefreshToken(token: string): Promise<string> {
    const existing = await this.prisma.refreshToken.findUnique({ where: { token } });
    if (!existing || existing.expiresAt.getTime() < Date.now()) {
      throw new Error('Invalid refresh token');
    }
    const userId = existing.userId;
    await this.prisma.refreshToken.delete({ where: { token } });
    return userId;
  }
}



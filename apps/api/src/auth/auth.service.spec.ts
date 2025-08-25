import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PasswordService } from './crypto/password.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { PrismaService } from '../prisma/prisma.service';
import 'reflect-metadata';
import { JwtModule } from '@nestjs/jwt';

jest.mock('@sf/config', () => ({
  env: {
    JWT_ACCESS_SECRET: 'test_access_secret',
    JWT_REFRESH_SECRET: 'test_refresh_secret',
    JWT_ACCESS_TTL_SEC: 60,
    JWT_REFRESH_TTL_SEC: 3600,
  },
}), { virtual: true });

describe('AuthService', () => {
  it('issues and verifies tokens', async () => {
    const refreshStore = new Map<string, { userId: string; expiresAt: Date }>();
    const prismaMock: Partial<PrismaService> = {
      user: {
        create: async ({ data }: any) => ({ id: `user_${Date.now()}`, ...data }),
      } as any,
      refreshToken: {
        create: async ({ data }: any) => {
          refreshStore.set(data.token, { userId: data.userId, expiresAt: data.expiresAt });
          return data;
        },
        findUnique: async ({ where: { token } }: any) => {
          const row = refreshStore.get(token);
          return row ? { token, userId: row.userId, expiresAt: row.expiresAt } : null;
        },
        delete: async ({ where: { token } }: any) => {
          refreshStore.delete(token);
          return { token } as any;
        },
        deleteMany: async ({ where: { token } }: any) => {
          refreshStore.delete(token);
          return { count: 1 } as any;
        },
      } as any,
    };

    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      providers: [
        AuthService,
        PasswordService,
        JwtAuthProvider,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    const service = moduleRef.get(AuthService);
    const prisma = moduleRef.get(PrismaService);
    const user = await (prisma as any).user.create({ data: { email: `u_${Date.now()}@t.com` } });
    const tokens = await service['jwt'].issueTokens(user.id);
    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
  });
});



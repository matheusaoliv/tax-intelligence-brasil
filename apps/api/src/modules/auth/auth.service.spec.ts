import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';

jest.mock('argon2', () => ({
  argon2id: 2,
  hash: jest.fn().mockResolvedValue('$argon2id$dummy'),
  verify: jest.fn().mockResolvedValue(false),
}));

describe('AuthService.login', () => {
  const prisma = { user: { findUnique: jest.fn() } };
  const service = new AuthService(prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('still runs a password hash verification for unknown e-mails (no timing oracle)', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'ninguem@example.test', password: 'senha-ficticia-123' }))
      .rejects.toThrow(UnauthorizedException);
    expect(argon2.verify).toHaveBeenCalledTimes(1);
  });
});

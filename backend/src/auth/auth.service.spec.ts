import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Mock bcrypt
vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
  hash: vi.fn(),
  compare: vi.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    } as any;

    jwtService = {
      signAsync: vi.fn(),
    } as any;

    service = new AuthService(prisma, jwtService);

    // Reset mocks
    vi.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    it('should register a new user successfully', async () => {
      const hashedPassword = 'hashed-password-123';
      const mockUser = {
        id: 'user-123',
        email: registerDto.email,
        name: registerDto.name,
        role: 'USER',
        createdAt: new Date(),
      };
      const mockToken = 'jwt-token-123';

      prisma.user.findUnique = vi.fn().mockResolvedValue(null);
      (bcrypt.hash as any).mockResolvedValue(hashedPassword);
      prisma.user.create = vi.fn().mockResolvedValue(mockUser);
      jwtService.signAsync = vi.fn().mockResolvedValue(mockToken);

      const result = await service.register(registerDto);

      expect(result).toEqual({
        user: mockUser,
        access_token: mockToken,
      });
      expect(bcrypt.hash).toHaveBeenCalledWith(registerDto.password, 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: registerDto.email,
          password: hashedPassword,
          name: registerDto.name,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });
    });

    it('should throw ConflictException when user already exists', async () => {
      const existingUser = {
        id: 'existing-user',
        email: registerDto.email,
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(existingUser);

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('should hash password with salt rounds of 10', async () => {
      prisma.user.findUnique = vi.fn().mockResolvedValue(null);
      (bcrypt.hash as any).mockResolvedValue('hashed');
      prisma.user.create = vi.fn().mockResolvedValue({
        id: '1',
        email: registerDto.email,
        name: registerDto.name,
        role: 'USER',
        createdAt: new Date(),
      });
      jwtService.signAsync = vi.fn().mockResolvedValue('token');

      await service.register(registerDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
    });

    it('should generate JWT token with correct payload', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        createdAt: new Date(),
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(null);
      (bcrypt.hash as any).mockResolvedValue('hashed');
      prisma.user.create = vi.fn().mockResolvedValue(mockUser);
      jwtService.signAsync = vi.fn().mockResolvedValue('token');

      await service.register(registerDto);

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        role: mockUser.role,
      });
    });

    it('should not include password in returned user object', async () => {
      prisma.user.findUnique = vi.fn().mockResolvedValue(null);
      (bcrypt.hash as any).mockResolvedValue('hashed');
      prisma.user.create = vi.fn().mockResolvedValue({
        id: 'user-123',
        email: registerDto.email,
        name: registerDto.name,
        role: 'USER',
        createdAt: new Date(),
      });
      jwtService.signAsync = vi.fn().mockResolvedValue('token');

      const result = await service.register(registerDto);

      expect(result.user).not.toHaveProperty('password');
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully with correct credentials', async () => {
      const mockUser = {
        id: 'user-123',
        email: loginDto.email,
        password: 'hashed-password',
        name: 'Test User',
        role: 'USER',
        createdAt: new Date(),
      };
      const mockToken = 'jwt-token-123';

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
      (bcrypt.compare as any).mockResolvedValue(true);
      jwtService.signAsync = vi.fn().mockResolvedValue(mockToken);

      const result = await service.login(loginDto);

      expect(result).toEqual({
        user: {
          id: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          role: mockUser.role,
          createdAt: mockUser.createdAt,
        },
        access_token: mockToken,
      });
      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      );
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      prisma.user.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      const mockUser = {
        id: 'user-123',
        email: loginDto.email,
        password: 'hashed-password',
        name: 'Test User',
        role: 'USER',
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
      (bcrypt.compare as any).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should not include password in returned user object', async () => {
      const mockUser = {
        id: 'user-123',
        email: loginDto.email,
        password: 'hashed-password',
        name: 'Test User',
        role: 'USER',
        createdAt: new Date(),
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
      (bcrypt.compare as any).mockResolvedValue(true);
      jwtService.signAsync = vi.fn().mockResolvedValue('token');

      const result = await service.login(loginDto);

      expect(result.user).not.toHaveProperty('password');
    });

    it('should generate JWT token with correct payload', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        password: 'hashed',
        name: 'Test User',
        role: 'ADMIN',
        createdAt: new Date(),
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);
      (bcrypt.compare as any).mockResolvedValue(true);
      jwtService.signAsync = vi.fn().mockResolvedValue('token');

      await service.login(loginDto);

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        role: mockUser.role,
      });
    });
  });

  describe('validateUser', () => {
    it('should return user when user exists', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);

      const result = await service.validateUser('user-123');

      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      });
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      prisma.user.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.validateUser('nonexistent-id')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should not include password in returned user object', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
      };

      prisma.user.findUnique = vi.fn().mockResolvedValue(mockUser);

      const result = await service.validateUser('user-123');

      expect(result).not.toHaveProperty('password');
      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.not.objectContaining({
            password: true,
          }),
        }),
      );
    });

    it('should validate multiple users independently', async () => {
      const user1 = {
        id: 'user-1',
        email: 'user1@example.com',
        name: 'User 1',
        role: 'USER',
      };
      const user2 = {
        id: 'user-2',
        email: 'user2@example.com',
        name: 'User 2',
        role: 'ADMIN',
      };

      prisma.user.findUnique = vi
        .fn()
        .mockResolvedValueOnce(user1)
        .mockResolvedValueOnce(user2);

      const result1 = await service.validateUser('user-1');
      const result2 = await service.validateUser('user-2');

      expect(result1).toEqual(user1);
      expect(result2).toEqual(user2);
    });
  });
});

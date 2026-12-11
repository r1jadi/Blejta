import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { CartService } from '../cart/cart.service';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser, JwtPayload, Role } from './auth.types';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const FORGOT_PASSWORD_MESSAGE = 'If an account with that email exists, a password reset link has been sent.';

/** Fields that are safe to send to the client. */
export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
} as const;

const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', BCRYPT_ROUNDS);

const hashToken =(token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly cartService: CartService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
  ) {}

  private signToken(user: { id: number; email: string; role: string }) {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role as Role };
    // Admin sessions are short-lived; the frontend also keeps them in sessionStorage.
    return this.jwtService.sign(payload, { expiresIn: user.role === 'admin' ? '1h' : '24h' });
  }

  /** Emails are stored lowercase, but older rows may not be, so look up case-insensitively. */
  private findByEmail(email: string) {
    return this.prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
  }

  async register({ email, password, name }: RegisterDto) {
    if (await this.findByEmail(email)) {
      throw new ConflictException('User with this email already exists');
    }

    const user = await this.prisma.user.create({
      data: { email, name, password: await bcrypt.hash(password, BCRYPT_ROUNDS), role: 'user' },
      select: publicUserSelect,
    });
    const cart = await this.cartService.getCart(user.id);

    return { user, token: this.signToken(user), cart: cart.items };
  }

  async login({ email, password }: LoginDto) {
    const user = await this.findByEmail(email);
    // Compare against a dummy hash when the user doesn't exist so response time doesn't reveal it.
    const hash = user?.password ?? DUMMY_HASH;
    const valid = await bcrypt.compare(password, hash);
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const cart = user.role === 'user' ? (await this.cartService.getCart(user.id)).items : null;
    const { id, name, role, createdAt } = user;

    return { user: { id, email: user.email, name, role, createdAt }, token: this.signToken(user), cart };
  }

  validateUser(userId: number): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    }) as Promise<AuthUser | null>;
  }

  async forgotPassword({ email }: ForgotPasswordDto) {
    const user = await this.findByEmail(email);
    // Same response either way, so the endpoint can't be used to discover accounts.
    if (!user) return { message: FORGOT_PASSWORD_MESSAGE };

    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: hashToken(token), // only the hash is stored; a DB leak can't be used to reset passwords
        resetTokenExpiry: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    await this.emailService.sendPasswordResetEmail(user.email, `${frontendUrl}/reset-password?token=${token}`);

    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  async resetPassword({ token, password }: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: { resetToken: hashToken(token), resetTokenExpiry: { gt: new Date() } },
    });
    if (!user) throw new BadRequestException('Invalid or expired reset token');

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    return { message: 'Password has been reset successfully' };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const { email, newPassword, confirmPassword, currentPassword } = dto;

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    if (newPassword && newPassword !== confirmPassword) {
      throw new BadRequestException('New password and confirm password do not match');
    }

    const emailChanged = !!email && email !== user.email.toLowerCase();
    if (emailChanged) {
      const existing = await this.findByEmail(email);
      if (existing && existing.id !== userId) throw new ConflictException('Email is already in use');
    }
    if (!emailChanged && !newPassword) {
      throw new BadRequestException('No changes to update');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(emailChanged && { email }),
        ...(newPassword && { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS) }),
      },
      select: publicUserSelect,
    });

    return {
      user: updatedUser,
      token: this.signToken(updatedUser),
      message: 'Profile updated successfully',
      passwordChanged: !!newPassword,
    };
  }
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { BCRYPT_ROUNDS, publicUserSelect } from '../auth/auth.service';
import type { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({ orderBy: { id: 'desc' }, select: publicUserSelect });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUserSelect });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  private async assertEmailFree(email: string, exceptId?: number) {
    const existing = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing && existing.id !== exceptId) throw new ConflictException('Email already in use');
  }

  async create(dto: CreateUserDto) {
    await this.assertEmailFree(dto.email);
    return this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        role: dto.role ?? 'user',
      },
      select: publicUserSelect,
    });
  }

  async update(id: number, dto: UpdateUserDto, me: AuthUser) {
    await this.findOne(id);
    if (id === me.id && dto.role && dto.role !== 'admin') {
      throw new BadRequestException("You can't remove your own admin role");
    }
    if (dto.email) await this.assertEmailFree(dto.email, id);

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.email && { email: dto.email }),
        ...(dto.role && { role: dto.role }),
        ...(dto.password && { password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS) }),
      },
      select: publicUserSelect,
    });
  }

  async remove(id: number, me: AuthUser) {
    if (id === me.id) throw new BadRequestException("You can't delete your own account");
    await this.findOne(id);
    await this.prisma.user.delete({ where: { id } }); // cart cascades; orders keep userId = null
    return { message: 'User deleted successfully' };
  }
}

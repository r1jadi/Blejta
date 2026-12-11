import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { AdminOnly } from '../auth/decorators/admin-only.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminCreateOrderDto, AdminUpdateOrderDto, UpdateOrderStatusDto } from './dto/admin-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-orders')
  myOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.findByUserId(user.id);
  }

  @AdminOnly()
  @Post('admin/create')
  createByAdmin(@Body() dto: AdminCreateOrderDto) {
    return this.ordersService.createByAdmin(dto);
  }

  @AdminOnly()
  @Get('admin/all')
  findAll() {
    return this.ordersService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.ordersService.findOneFor(id, user);
  }

  @AdminOnly()
  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AdminUpdateOrderDto) {
    return this.ordersService.update(id, dto);
  }

  @AdminOnly()
  @Patch(':id')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() { status }: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, status);
  }

  @AdminOnly()
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.remove(id);
  }
}

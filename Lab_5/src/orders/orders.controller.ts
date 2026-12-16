import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequestIdService } from '../shared/request-id.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderEntity } from './entities/order.entity.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  private readonly logger = new Logger(OrdersController.name);

  constructor(
    private readonly ordersService: OrdersService,
    // Scope.REQUEST: на кожен запит створюється новий екземпляр
    private readonly requestIdService: RequestIdService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Res({ passthrough: true }) res: Response,
    @Body() createOrderDto: CreateOrderDto,
  ): OrderEntity {
    this.markRequest(res, 'POST /orders');
    return this.ordersService.createOrder(createOrderDto);
  }

  @Get()
  findAll(@Res({ passthrough: true }) res: Response): OrderEntity[] {
    this.markRequest(res, 'GET /orders');
    return this.ordersService.findAll();
  }

  private markRequest(res: Response, action: string): void {
    res.setHeader('X-Request-Id', this.requestIdService.requestId);
    this.logger.log(
      `${action} -> requestId=${this.requestIdService.requestId}, екземпляр #${this.requestIdService.instanceNumber}`,
    );
  }
}

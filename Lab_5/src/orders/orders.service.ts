import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CoursesService } from '../courses/courses.service.js';
import { STORE_CONFIG } from '../shared/config/app-config.provider.js';
import type { StoreConfig } from '../shared/config/app-config.provider.js';
import { FEE_CALCULATOR } from '../shared/config/fee-calculator.provider.js';
import type { FeeCalculator } from '../shared/config/fee-calculator.provider.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderEntity } from './entities/order.entity.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  /** In-memory список оформлених замовлень. */
  private readonly orders: OrderEntity[] = [];

  constructor(
    // сервіс іншого feature-модуля (доступний завдяки exports у CoursesModule)
    private readonly coursesService: CoursesService,
    // custom provider useValue — ін'єкція за рядковим токеном
    @Inject(STORE_CONFIG) private readonly config: StoreConfig,
    // custom provider useFactory — ін'єкція за рядковим токеном
    @Inject(FEE_CALCULATOR) private readonly feeCalculator: FeeCalculator,
  ) {}

  onModuleInit(): void {
    this.logger.log(
      'Сервіс замовлень успішно підключено до білінгу та каталогу.',
    );
  }

  createOrder(dto: CreateOrderDto): OrderEntity {
    this.assertValid(dto);

    // Якщо товару немає, findOne кидає NotFoundException (404)
    const product = this.coursesService.findOne(dto.productId);

    const subtotal = this.round(product.price * dto.quantity);
    const taxAmount = this.feeCalculator.calculateTax(subtotal);

    const order: OrderEntity = {
      orderId: `ord-${randomUUID()}`,
      customerEmail: dto.customerEmail,
      productId: product.id,
      productTitle: product.title,
      productSlug: product.slug,
      unitPrice: product.price,
      quantity: dto.quantity,
      subtotal,
      taxAmount,
      total: this.round(subtotal + taxAmount),
      currency: this.config.defaultCurrency,
      status: 'confirmed',
      createdAt: new Date(),
    };

    this.orders.push(order);
    return order;
  }

  findAll(): OrderEntity[] {
    return this.orders;
  }

  private assertValid(dto: CreateOrderDto): void {
    const errors: string[] = [];

    if (typeof dto?.productId !== 'string' || dto.productId.trim() === '') {
      errors.push('productId має бути непорожнім рядком');
    }
    if (!Number.isInteger(dto?.quantity) || dto.quantity < 1) {
      errors.push('quantity має бути цілим числом не менше 1');
    }
    if (
      typeof dto?.customerEmail !== 'string' ||
      !EMAIL_PATTERN.test(dto.customerEmail)
    ) {
      errors.push('customerEmail має бути коректною email-адресою');
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  /** Округлення грошових сум до копійок. */
  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

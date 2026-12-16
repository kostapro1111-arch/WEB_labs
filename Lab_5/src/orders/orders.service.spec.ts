import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CoursesService } from '../courses/courses.service.js';
import { SlugService } from '../shared/slug/slug.service.js';
import { OrdersService } from './orders.service.js';

describe('OrdersService', () => {
  let orders: OrdersService;

  beforeEach(() => {
    const courses = new CoursesService(new SlugService());
    courses.onModuleInit(); // завантажуємо початкові дані (course-1, course-2)

    orders = new OrdersService(
      courses,
      { storeName: 'Test', defaultCurrency: 'UAH', taxPercent: 20 },
      { calculateTax: (amount: number) => Math.round(amount * 20) / 100 },
    );
  });

  it('рахує підсумок: subtotal + податок', () => {
    const order = orders.createOrder({
      productId: 'course-1',
      quantity: 2,
      customerEmail: 'student@college.edu',
    });

    expect(order.subtotal).toBe(3998);
    expect(order.taxAmount).toBe(799.6);
    expect(order.total).toBe(4797.6);
    expect(order.currency).toBe('UAH');
    expect(order.status).toBe('confirmed');
    expect(orders.findAll()).toHaveLength(1);
  });

  it('кидає NotFoundException для неіснуючого товару', () => {
    expect(() =>
      orders.createOrder({
        productId: 'no-such-course',
        quantity: 1,
        customerEmail: 'student@college.edu',
      }),
    ).toThrow(NotFoundException);
  });

  it('кидає BadRequestException для некоректної кількості', () => {
    expect(() =>
      orders.createOrder({
        productId: 'course-1',
        quantity: 0,
        customerEmail: 'student@college.edu',
      }),
    ).toThrow(BadRequestException);
  });
});

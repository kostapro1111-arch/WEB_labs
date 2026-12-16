import { IsEmail, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

/** Контракт створення замовлення. */
export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  readonly productId: string;

  @IsInt()
  @Min(1)
  readonly quantity: number;

  @IsEmail()
  readonly customerEmail: string;
}

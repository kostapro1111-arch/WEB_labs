// ===== Рівень 1: базові типи =====

export type EntityId = string | number;

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface BaseProduct {
  readonly id: EntityId;
  title: string;
  price: number;
  description?: string;
  tags: string[];
  inStock: boolean;
}

// Варіант 9: Онлайн-курси та підписки
export interface Product extends BaseProduct {
  durationHours: number;
  difficultyLevel: DifficultyLevel;
}

// ===== Рівень 2: життєвий цикл замовлення =====

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

// Варіант 9: способи доставки
export type DeliveryMethod = "instant_access" | "gift_voucher";

export interface CartItem {
  product: Product;
  quantity: number;
}

export type TimestampMetadata = {
  readonly createdAt: Date;
  updatedAt: Date;
};

export type Order = {
  readonly orderId: string;
  customerEmail: string;
  items: CartItem[];
  status: OrderStatus;
  delivery: DeliveryMethod;
} & TimestampMetadata;

// ===== Рівень 3: способи оплати (Discriminated Union) =====

export type CreditCardPayment = {
  type: "card";
  cardNumber: string;
  cardHolder: string;
  cvv: string;
};

export type CashOnDeliveryPayment = {
  type: "cash";
  cashAmountToPay: number;
};

export type OnlineServicePayment = {
  type: "online_service";
  serviceName: "ApplePay" | "GooglePay";
  transactionRef: string;
};

export type PaymentDetails =
  | CreditCardPayment
  | CashOnDeliveryPayment
  | OnlineServicePayment;

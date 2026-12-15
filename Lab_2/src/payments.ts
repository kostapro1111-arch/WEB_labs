import type { CreditCardPayment, PaymentDetails } from "./types.js";

/** Custom type guard. */
export function isCreditCardPayment(
  payment: PaymentDetails,
): payment is CreditCardPayment {
  return payment.type === "card";
}

export function maskCardNumber(payment: PaymentDetails): string {
  if (isCreditCardPayment(payment)) {
    const digits = payment.cardNumber.replace(/\s+/g, "");
    return `**** **** **** ${digits.slice(-4)}`;
  }
  return "Не вимагає маскування";
}

export function processPayment(payment: PaymentDetails, amount: number): string {
  switch (payment.type) {
    case "card":
      return `Успішно списано ${amount} грн з картки платника ${payment.cardHolder}.`;
    case "cash":
      return payment.cashAmountToPay > amount
        ? `Підготуйте решту: ${payment.cashAmountToPay - amount} грн (з ${payment.cashAmountToPay} грн).`
        : `Готівка при отриманні: рівно ${amount} грн.`;
    case "online_service":
      return `Авторизацію через ${payment.serviceName} підтверджено (ref: ${payment.transactionRef}).`;
    default: {
      const _exhaustiveCheck: never = payment;
      throw new Error(`Невідомий спосіб оплати: ${JSON.stringify(_exhaustiveCheck)}`);
    }
  }
}

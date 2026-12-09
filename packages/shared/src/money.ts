import { z } from "zod";
import type { components } from "@ustorent/api-contract";

export type CurrencyCode = components["schemas"]["CurrencyCode"];
export type Money = components["schemas"]["Money"];
export type PricingUnit = components["schemas"]["PricingUnit"];
export type PriceRate = components["schemas"]["PriceRate"];

export const CurrencyCodeSchema = z.literal("KGS");

export const MoneySchema = z.object({
  amount: z
    .number()
    .int("Сумма денег должна передаваться строго целым числом в тыйынах (без float)")
    .nonnegative("Сумма не может быть отрицательной")
    .max(Number.MAX_SAFE_INTEGER),
  currency: CurrencyCodeSchema,
});

export const PricingUnitSchema = z.enum(["hour", "shift", "day", "visit"]);

export const PriceRateSchema = z.object({
  unit: PricingUnitSchema,
  price: MoneySchema,
});

const TYIYN_PER_SOM = 100;

/**
 * Конвертирует целые сомы в тыйыны (1 сом = 100 тыйынов).
 * Дробные числа запрещены во избежание ошибок плавающей точки IEEE 754.
 */
export function somToTyiyn(wholeSoms: number, currency: CurrencyCode = "KGS"): Money {
  if (!Number.isInteger(wholeSoms) || wholeSoms < 0) {
    throw new Error(`Ожидалось неотрицательное целое число сомов, получено: ${wholeSoms}`);
  }
  return {
    amount: wholeSoms * TYIYN_PER_SOM,
    currency,
  };
}

export function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new Error(`Несовпадение валют ISO 4217: ${a.currency} и ${b.currency}`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return {
    amount: a.amount + b.amount,
    currency: a.currency,
  };
}

export function multiplyMoney(unitPrice: Money, unitsCount: number): Money {
  if (!Number.isInteger(unitsCount) || unitsCount < 0) {
    throw new Error(`Количество единиц аренды должно быть целым неотрицательным числом: ${unitsCount}`);
  }
  return {
    amount: unitPrice.amount * unitsCount,
    currency: unitPrice.currency,
  };
}

/**
 * Вычисляет комиссию платформы в базисных пунктах (100 bps = 1%, 700 bps = 7%)
 * строго через целочисленную арифметику BigInt с банковским округлением до ближайшего тыйына.
 */
export function calculateCommissionBps(subtotal: Money, feeBps: number): Money {
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 10_000) {
    throw new Error(`Некорректная ставка комиссии в базисных пунктах: ${feeBps}`);
  }
  const amountBig = BigInt(subtotal.amount);
  const bpsBig = BigInt(feeBps);
  const commissionBig = (amountBig * bpsBig + 5000n) / 10000n;
  return {
    amount: Number(commissionBig),
    currency: subtotal.currency,
  };
}

export interface SafeDealBreakdown {
  rentalSubtotal: Money;
  depositAmount: Money;
  platformCommission: Money;
  payoutToOwner: Money;
  totalFrozenInEscrow: Money;
}

export function calculateSafeDealBreakdown(params: {
  unitPrice: Money;
  unitsCount: number;
  deposit: Money | null;
  serviceFeeBps: number;
}): SafeDealBreakdown {
  const rentalSubtotal = multiplyMoney(params.unitPrice, params.unitsCount);
  const depositAmount: Money = params.deposit ?? { amount: 0, currency: params.unitPrice.currency };
  assertSameCurrency(rentalSubtotal, depositAmount);

  const platformCommission = calculateCommissionBps(rentalSubtotal, params.serviceFeeBps);
  const payoutToOwner: Money = {
    amount: rentalSubtotal.amount - platformCommission.amount,
    currency: rentalSubtotal.currency,
  };
  const totalFrozenInEscrow = addMoney(rentalSubtotal, depositAmount);

  return {
    rentalSubtotal,
    depositAmount,
    platformCommission,
    payoutToOwner,
    totalFrozenInEscrow,
  };
}

/**
 * Форматирует сумму из тыйынов в человекочитаемую строку для клиента в Кыргызстане.
 * Пример: { amount: 250000, currency: "KGS" } -> "2 500 сом"
 */
export function formatMoney(money: Money, options?: { showTyiyn?: boolean }): string {
  const parsed = MoneySchema.parse(money);
  const wholeSoms = Math.trunc(parsed.amount / TYIYN_PER_SOM);
  const remainderTyiyn = parsed.amount % TYIYN_PER_SOM;

  const formattedWhole = wholeSoms.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  const currencyLabel = parsed.currency === "KGS" ? "сом" : parsed.currency;

  if (options?.showTyiyn || remainderTyiyn > 0) {
    const paddedTyiyn = remainderTyiyn.toString().padStart(2, "0");
    return `${formattedWhole},${paddedTyiyn}\u00A0${currencyLabel}`;
  }

  return `${formattedWhole}\u00A0${currencyLabel}`;
}

export const PRICING_UNIT_LABELS: Record<PricingUnit, string> = {
  hour: "час",
  shift: "смена (8 ч)",
  day: "сутки",
  visit: "выезд / услуга",
};

export const PRICING_UNIT_SHORT_LABELS: Record<PricingUnit, string> = {
  hour: "час",
  shift: "смена",
  day: "сутки",
  visit: "выезд",
};

export function formatPriceRate(rate: PriceRate): string {
  return `${formatMoney(rate.price)} / ${PRICING_UNIT_SHORT_LABELS[rate.unit]}`;
}

import { describe, expect, it } from "vitest";
import {
  MoneySchema,
  UtcIsoDateTimeSchema,
  buildCategoryAttributesValidator,
  calculateSafeDealBreakdown,
  createDemoBooking,
  DEMO_CATEGORIES,
  formatCardHighlightAttributes,
  formatMoney,
  generateIdempotencyKey,
  hasUtcSlotOverlap,
  IdempotencyKeySchema,
  isConflictError,
  queryDemoListings,
  somToTyiyn,
  toUserFriendlyErrorMessage,
} from "../src/index";

describe("UstoRent Shared Domain Standards", () => {
  it("считает деньги строго в целых тыйынах (KGS) и отвергает float", () => {
    expect(() => MoneySchema.parse({ amount: 150.75, currency: "KGS" })).toThrow();

    const rate = somToTyiyn(2800);
    expect(rate).toEqual({ amount: 280_000, currency: "KGS" });
    expect(formatMoney(rate)).toBe("2\u00A0800\u00A0сом");

    const breakdown = calculateSafeDealBreakdown({
      unitPrice: somToTyiyn(2800),
      unitsCount: 4,
      deposit: somToTyiyn(5000),
      serviceFeeBps: 700, // 7%
    });

    // 2800 * 4 = 11 200 сом (1 120 000 тыйынов)
    expect(breakdown.rentalSubtotal.amount).toBe(1_120_000);
    // Комиссия 7% от 11 200 = 784 сом (78 400 тыйынов)
    expect(breakdown.platformCommission.amount).toBe(78_400);
    // К выплате владельцу = 10 416 сом (1 041 600 тыйынов)
    expect(breakdown.payoutToOwner.amount).toBe(1_041_600);
    // Заморожено в эскроу (аренда + залог) = 16 200 сом (1 620 000 тыйынов)
    expect(breakdown.totalFrozenInEscrow.amount).toBe(1_620_000);
  });

  it("принимает даты строго в ISO 8601 UTC (с суффиксом Z) и находит пересечения слотов", () => {
    expect(UtcIsoDateTimeSchema.safeParse("2026-12-10T03:00:00Z").success).toBe(true);
    expect(UtcIsoDateTimeSchema.safeParse("2026-12-10T09:00:00+06:00").success).toBe(false);
    expect(UtcIsoDateTimeSchema.safeParse("10.12.2026").success).toBe(false);

    const existing = [{ startAt: "2026-12-10T03:00:00Z", endAt: "2026-12-10T11:00:00Z" }];
    expect(
      hasUtcSlotOverlap(
        { startAt: "2026-12-10T05:00:00Z", endAt: "2026-12-10T08:00:00Z" },
        existing
      )
    ).toBe(true);
    expect(
      hasUtcSlotOverlap(
        { startAt: "2026-12-10T11:00:00Z", endAt: "2026-12-10T15:00:00Z" },
        existing
      )
    ).toBe(false);
  });

  it("валидирует и форматирует полиморфные атрибуты трактора, болгарки и сварщика", () => {
    const welderCategory = DEMO_CATEGORIES.find((c) => c.slug === "welders");
    expect(welderCategory).toBeDefined();
    if (!welderCategory) return;

    const validator = buildCategoryAttributesValidator(welderCategory.attributeSchema);
    expect(
      validator.safeParse({
        weldingType: "tig",
        experienceYears: 11,
        hasOwnGenerator: true,
      }).success
    ).toBe(true);

    expect(
      validator.safeParse({
        weldingType: "invalid_mode",
      }).success
    ).toBe(false);

    const badges = formatCardHighlightAttributes(welderCategory.attributeSchema, {
      weldingType: "tig",
      experienceYears: 11,
      hasOwnGenerator: true,
    });

    expect(badges).toEqual([
      { key: "weldingType", label: "Основной вид сварки", formattedValue: "Аргон (TIG)" },
      { key: "experienceYears", label: "Стаж мастера", formattedValue: "11 лет" },
      { key: "hasOwnGenerator", label: "Свой генератор на выезд", formattedValue: "Да" },
    ]);
  });

  it("ищет по единому каталогу («сварка» возвращает и сварочный аппарат, и мастера-сварщика)", () => {
    const allResults = queryDemoListings({ kind: "all", q: "свар" });
    const kinds = new Set(allResults.items.map((item) => item.kind));
    expect(kinds.has("equipment")).toBe(true);
    expect(kinds.has("service")).toBe(true);
  });

  it("защищает от двойного списания по Idempotency-Key и возвращает 409 Conflict при занятых датах", () => {
    const key = generateIdempotencyKey();
    expect(IdempotencyKeySchema.safeParse(key).success).toBe(true);

    const payload = {
      listingId: "lst-makita-ga9020-bishkek",
      pricingUnit: "day" as const,
      unitsCount: 2,
      startAtUtc: "2026-12-20T03:00:00Z",
      endAtUtc: "2026-12-22T03:00:00Z",
    };

    const first = createDemoBooking(payload, key);
    const duplicateRetry = createDemoBooking(payload, key);
    expect(duplicateRetry.bookingId).toBe(first.bookingId);

    // Другой клиент пытается занять пересекающийся день с новым ключом -> 409 Conflict (RFC 9457)
    const secondClientKey = generateIdempotencyKey();
    let caughtError: unknown;
    try {
      createDemoBooking(
        {
          ...payload,
          startAtUtc: "2026-12-21T03:00:00Z",
          endAtUtc: "2026-12-23T03:00:00Z",
        },
        secondClientKey
      );
    } catch (err) {
      caughtError = err;
    }

    expect(isConflictError(caughtError)).toBe(true);
    expect(toUserFriendlyErrorMessage(caughtError)).toContain("уже забронирована");
  });
});

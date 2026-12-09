import { z } from "zod";
import type { components } from "@ustorent/api-contract";

export type BookedSlotUtc = components["schemas"]["BookedSlotUtc"];

const ISO_8601_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

/**
 * Строгая валидация даты/времени в формате ISO 8601 строго в UTC (суффикс Z).
 * Пример: "2026-12-10T03:00:00Z"
 */
export const UtcIsoDateTimeSchema = z
  .string()
  .regex(ISO_8601_UTC_REGEX, "Дата должна быть в формате ISO 8601 UTC (например, 2026-12-10T03:00:00Z)")
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Некорректная календарная дата ISO 8601",
  });

export const BookedSlotUtcSchema = z
  .object({
    startAt: UtcIsoDateTimeSchema,
    endAt: UtcIsoDateTimeSchema,
  })
  .refine((slot) => Date.parse(slot.endAt) > Date.parse(slot.startAt), {
    message: "Дата окончания аренды (endAt) должна быть позже даты начала (startAt)",
  });

/**
 * Проверяет пересечение выбранного интервала бронирования с уже занятыми слотами (в UTC).
 */
export function hasUtcSlotOverlap(
  candidate: BookedSlotUtc,
  existingSlots: readonly BookedSlotUtc[]
): boolean {
  const startMs = Date.parse(candidate.startAt);
  const endMs = Date.parse(candidate.endAt);

  return existingSlots.some((slot) => {
    const bookedStart = Date.parse(slot.startAt);
    const bookedEnd = Date.parse(slot.endAt);
    return startMs < bookedEnd && endMs > bookedStart;
  });
}

/**
 * Переводит UTC-дату в локальную таймзону пользователя (по умолчанию Asia/Bishkek, UTC+6)
 * исключительно на уровне UI-отображения.
 */
export function formatUtcForDisplay(
  utcIso: string,
  timeZone: string = "Asia/Bishkek",
  includeTime: boolean = true
): string {
  const parsed = UtcIsoDateTimeSchema.safeParse(utcIso);
  if (!parsed.success) {
    return "Дата уточняется";
  }

  const date = new Date(parsed.data);
  const formatter = new Intl.DateTimeFormat("ru-KG", {
    timeZone,
    day: "numeric",
    month: "short",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });

  return formatter.format(date);
}

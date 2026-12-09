import type { IdempotencyKey } from "../idempotency";
import type { BookingResponse, CreateBookingRequest } from "../schemas/catalog";

/**
 * Outbound Port для создания бронирования с Безопасной сделкой.
 * Обязывает передавать Idempotency-Key (UUID v4) для защиты от двойного списания.
 */
export interface IBookingRepository {
  createBooking(
    payload: CreateBookingRequest,
    idempotencyKey: IdempotencyKey,
    signal?: AbortSignal
  ): Promise<BookingResponse>;
}

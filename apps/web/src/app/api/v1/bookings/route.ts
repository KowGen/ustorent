import { NextResponse, type NextRequest } from "next/server";
import {
  createDemoBooking,
  CreateBookingRequestSchema,
  IdempotencyKeySchema,
  ProblemDetailsError,
} from "@ustorent/shared";

export async function POST(request: NextRequest) {
  const rawIdempotencyKey = request.headers.get("Idempotency-Key");
  const parsedKey = IdempotencyKeySchema.safeParse(rawIdempotencyKey);

  if (!parsedKey.success) {
    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/missing-idempotency-key",
        title: "Отсутствует заголовок Idempotency-Key",
        status: 400,
        detail:
          "Для финансовых операций и бронирования обязателен заголовок Idempotency-Key в формате UUID v4.",
        instance: request.nextUrl.pathname,
      },
      {
        status: 400,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/invalid-json",
        title: "Некорректный формат JSON",
        status: 400,
        detail: "Тело запроса должно содержать валидный JSON.",
        instance: request.nextUrl.pathname,
      },
      {
        status: 400,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }

  const parsedPayload = CreateBookingRequestSchema.safeParse(rawBody);
  if (!parsedPayload.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsedPayload.error.issues) {
      const key = issue.path.join(".") || "body";
      errors[key] = [...(errors[key] ?? []), issue.message];
    }

    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/validation-error",
        title: "Ошибка проверки данных бронирования",
        status: 422,
        detail: "Проверьте выбранный период аренды и параметры заказа.",
        instance: request.nextUrl.pathname,
        errors,
      },
      {
        status: 422,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }

  try {
    const booking = createDemoBooking(parsedPayload.data, parsedKey.data);
    return NextResponse.json(booking, { status: 201 });
  } catch (err) {
    if (err instanceof ProblemDetailsError) {
      return NextResponse.json(err.problem, {
        status: err.status,
        headers: { "Content-Type": "application/problem+json" },
      });
    }
    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/internal-error",
        title: "Внутренняя ошибка сервера",
        status: 500,
        detail: "Не удалось создать бронирование. Повторите попытку.",
        instance: request.nextUrl.pathname,
      },
      {
        status: 500,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }
}

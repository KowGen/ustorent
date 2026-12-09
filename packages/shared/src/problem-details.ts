import { z } from "zod";
import type { components } from "@ustorent/api-contract";

export type ProblemDetails = components["schemas"]["ProblemDetails"];

/**
 * Схема ошибки API по стандарту RFC 9457 (Problem Details for HTTP APIs)
 */
export const ProblemDetailsSchema = z.object({
  type: z.string().min(1),
  title: z.string().min(1),
  status: z.number().int().min(100).max(599),
  detail: z.string(),
  instance: z.string(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
});

export class ProblemDetailsError extends Error {
  public readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail || problem.title);
    this.name = "ProblemDetailsError";
    this.problem = problem;
  }

  public get status(): number {
    return this.problem.status;
  }

  public get isBookingConflict(): boolean {
    return this.problem.status === 409;
  }

  public get isUnauthorized(): boolean {
    return this.problem.status === 401;
  }

  public get isForbidden(): boolean {
    return this.problem.status === 403;
  }

  public get isValidationError(): boolean {
    return this.problem.status === 422 || this.problem.status === 400;
  }
}

export class NetworkOfflineError extends Error {
  constructor(
    message: string = "Нет соединения с сервером. Проверьте интернет — ваши введённые данные сохранены."
  ) {
    super(message);
    this.name = "NetworkOfflineError";
  }
}

export function isConflictError(error: unknown): error is ProblemDetailsError {
  return error instanceof ProblemDetailsError && error.isBookingConflict;
}

export function toUserFriendlyErrorMessage(error: unknown): string {
  if (error instanceof NetworkOfflineError) {
    return error.message;
  }

  if (error instanceof ProblemDetailsError) {
    if (error.isBookingConflict) {
      return (
        error.problem.detail ||
        "Эти даты только что забронировал другой клиент. Выберите другое свободное окно в календаре."
      );
    }
    if (error.isUnauthorized) {
      return "Войдите в аккаунт, чтобы оформить безопасную сделку.";
    }
    if (error.isForbidden) {
      return "У вашего аккаунта нет прав на это действие.";
    }
    if (error.problem.errors) {
      const messages = Object.values(error.problem.errors).flat();
      if (messages.length > 0) {
        return messages.join(" ");
      }
    }
    return error.problem.detail || error.problem.title;
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }

  return "Произошла непредвиденная ошибка. Попробуйте обновить страницу через пару секунд.";
}

import { z } from "zod";
import type { IAuthTokenStorage } from "../ports/auth-token-storage";
import { IdempotencyKeySchema } from "../idempotency";
import {
  NetworkOfflineError,
  ProblemDetailsError,
  ProblemDetailsSchema,
} from "../problem-details";

export interface HttpClientConfig {
  baseUrl: string;
  platform: "web" | "mobile";
  tokenStorage?: IAuthTokenStorage;
  timeoutMs?: number;
}

export interface HttpRequestOptions<TResponse> {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  idempotencyKey?: string;
  responseSchema: z.ZodType<TResponse>;
  signal?: AbortSignal;
}

/**
 * Единый HTTP-адаптер (Web + Mobile) с поддержкой:
 * - RFC 9457 (application/problem+json)
 * - Idempotency-Key (UUID v4) для финансовых и бронирующих мутаций
 * - HttpOnly cookies на Web (`credentials: "include"`) и Bearer JWT из SecureStore на Mobile
 * - Строгой Zod-валидации ответов на границе сети
 */
export class HttpApiClient {
  private readonly baseUrl: string;
  private readonly platform: "web" | "mobile";
  private readonly tokenStorage?: IAuthTokenStorage;
  private readonly timeoutMs: number;

  constructor(config: HttpClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.platform = config.platform;
    this.tokenStorage = config.tokenStorage;
    this.timeoutMs = config.timeoutMs ?? 12_000;
  }

  public async request<TResponse>(options: HttpRequestOptions<TResponse>): Promise<TResponse> {
    const url = this.buildUrl(options.path, options.query);
    const headers: Record<string, string> = {
      Accept: "application/json, application/problem+json",
    };

    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (options.idempotencyKey !== undefined) {
      const validKey = IdempotencyKeySchema.parse(options.idempotencyKey);
      headers["Idempotency-Key"] = validKey;
    }

    if (this.platform === "mobile" && this.tokenStorage) {
      const token = await this.tokenStorage.getAccessToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), this.timeoutMs);

    const combinedSignal = options.signal
      ? this.mergeSignals(options.signal, timeoutController.signal)
      : timeoutController.signal;

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        credentials: this.platform === "web" ? "include" : "omit",
        signal: combinedSignal,
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === "AbortError" && options.signal?.aborted) {
        throw err;
      }
      throw new NetworkOfflineError();
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      await this.throwProblemDetails(response, options.path);
    }

    const rawJson: unknown = await response.json();
    return options.responseSchema.parse(rawJson);
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>
  ): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const resolvedBase =
      this.baseUrl.startsWith("/")
        ? `${typeof globalThis.location !== "undefined" ? globalThis.location.origin : "http://localhost:3000"}${this.baseUrl}`
        : this.baseUrl;
    const fullUrl = new URL(`${resolvedBase}${normalizedPath}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") {
          fullUrl.searchParams.set(key, String(value));
        }
      }
    }
    return fullUrl.toString();
  }

  private async throwProblemDetails(response: Response, fallbackInstance: string): Promise<never> {
    try {
      const rawBody: unknown = await response.json();
      const parsedProblem = ProblemDetailsSchema.safeParse(rawBody);
      if (parsedProblem.success) {
        throw new ProblemDetailsError(parsedProblem.data);
      }
    } catch (inner) {
      if (inner instanceof ProblemDetailsError) {
        throw inner;
      }
    }

    throw new ProblemDetailsError({
      type: `https://api.ustorent.kg/problems/http-${response.status}`,
      title: `Ошибка сервера (${response.status})`,
      status: response.status,
      detail: response.statusText || "Сервер временно не смог обработать запрос.",
      instance: fallbackInstance,
    });
  }

  private mergeSignals(a: AbortSignal, b: AbortSignal): AbortSignal {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    if (a.aborted || b.aborted) {
      controller.abort();
      return controller.signal;
    }
    a.addEventListener("abort", onAbort, { once: true });
    b.addEventListener("abort", onAbort, { once: true });
    return controller.signal;
  }
}

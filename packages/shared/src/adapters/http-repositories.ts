import type { ICatalogRepository } from "../ports/catalog-repository";
import type { IBookingRepository } from "../ports/booking-repository";
import type { IdempotencyKey } from "../idempotency";
import {
  BookingResponseSchema,
  CatalogSearchQuerySchema,
  CategoryListResponseSchema,
  CreateBookingRequestSchema,
  ListingDetailResponseSchema,
  ListingPageResponseSchema,
  type BookingResponse,
  type CatalogSearchQuery,
  type CategoryListResponse,
  type CreateBookingRequest,
  type ListingDetailResponse,
  type ListingKindFilter,
  type ListingPageResponse,
} from "../schemas/catalog";
import type { HttpApiClient } from "./http-client";

export class HttpCatalogRepository implements ICatalogRepository {
  constructor(private readonly client: HttpApiClient) {}

  public async getCategories(
    kind?: ListingKindFilter,
    signal?: AbortSignal
  ): Promise<CategoryListResponse> {
    return this.client.request({
      method: "GET",
      path: "/categories",
      query: { kind },
      responseSchema: CategoryListResponseSchema,
      signal,
    });
  }

  public async getListings(
    rawQuery: Partial<CatalogSearchQuery>,
    signal?: AbortSignal
  ): Promise<ListingPageResponse> {
    const validQuery = CatalogSearchQuerySchema.parse(rawQuery);
    return this.client.request({
      method: "GET",
      path: "/listings",
      query: {
        kind: validQuery.kind,
        categorySlug: validQuery.categorySlug,
        city: validQuery.city,
        q: validQuery.q,
        onlySafeDeal: validQuery.onlySafeDeal,
        noDeposit: validQuery.noDeposit,
        withOperator: validQuery.withOperator,
        attrs: validQuery.attrs,
        sort: validQuery.sort,
        page: validQuery.page,
        pageSize: validQuery.pageSize,
      },
      responseSchema: ListingPageResponseSchema,
      signal,
    });
  }

  public async getListingBySlug(
    slug: string,
    signal?: AbortSignal
  ): Promise<ListingDetailResponse> {
    return this.client.request({
      method: "GET",
      path: `/listings/${encodeURIComponent(slug)}`,
      responseSchema: ListingDetailResponseSchema,
      signal,
    });
  }
}

export class HttpBookingRepository implements IBookingRepository {
  constructor(private readonly client: HttpApiClient) {}

  public async createBooking(
    payload: CreateBookingRequest,
    idempotencyKey: IdempotencyKey,
    signal?: AbortSignal
  ): Promise<BookingResponse> {
    const validPayload = CreateBookingRequestSchema.parse(payload);
    return this.client.request({
      method: "POST",
      path: "/bookings",
      body: validPayload,
      idempotencyKey,
      responseSchema: BookingResponseSchema,
      signal,
    });
  }
}

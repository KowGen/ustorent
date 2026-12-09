import type {
  CatalogSearchQuery,
  CategoryListResponse,
  ListingDetailResponse,
  ListingKindFilter,
  ListingPageResponse,
} from "../schemas/catalog";

/**
 * Outbound Port (Clean Architecture):
 * UI-компоненты и хуки зависят только от этого интерфейса и не знают о fetch/HTTP.
 */
export interface ICatalogRepository {
  getCategories(kind?: ListingKindFilter, signal?: AbortSignal): Promise<CategoryListResponse>;
  getListings(
    query: Partial<CatalogSearchQuery>,
    signal?: AbortSignal
  ): Promise<ListingPageResponse>;
  getListingBySlug(slug: string, signal?: AbortSignal): Promise<ListingDetailResponse>;
}

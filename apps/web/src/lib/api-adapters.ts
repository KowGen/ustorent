import {
  getDemoListingDetailBySlug,
  HttpApiClient,
  HttpBookingRepository,
  HttpCatalogRepository,
  queryDemoCategories,
  queryDemoListings,
  type CatalogSearchQuery,
  type CategoryListResponse,
  type IBookingRepository,
  type ICatalogRepository,
  type ListingDetailResponse,
  type ListingKindFilter,
  type ListingPageResponse,
} from "@ustorent/shared";
import { webEnv } from "./env";

class InMemoryDemoCatalogAdapter implements ICatalogRepository {
  public async getCategories(kind: ListingKindFilter = "all"): Promise<CategoryListResponse> {
    return queryDemoCategories(kind);
  }

  public async getListings(query: Partial<CatalogSearchQuery>): Promise<ListingPageResponse> {
    return queryDemoListings(query);
  }

  public async getListingBySlug(slug: string): Promise<ListingDetailResponse> {
    return getDemoListingDetailBySlug(slug);
  }
}

const browserHttpClient = new HttpApiClient({
  baseUrl: webEnv.NEXT_PUBLIC_ENABLE_DEMO_API ? "/api/v1" : webEnv.NEXT_PUBLIC_API_BASE_URL,
  platform: "web",
});

const serverHttpClient = new HttpApiClient({
  baseUrl: webEnv.BACKEND_INTERNAL_API_URL,
  platform: "web",
});

export const browserCatalogRepository: ICatalogRepository = new HttpCatalogRepository(
  browserHttpClient
);

export const browserBookingRepository: IBookingRepository = new HttpBookingRepository(
  browserHttpClient
);

/**
 * На сервере Next.js (SSR/ISR):
 * - Если включён демо-режим (пока бэкенд на порту 8000 в разработке) — используется InMemory-адаптер того же порта ICatalogRepository.
 * - В боевом режиме — запросы идут напрямую во внутренний Backend API Gateway (порт 8000).
 */
export function getServerCatalogRepository(): ICatalogRepository {
  if (webEnv.NEXT_PUBLIC_ENABLE_DEMO_API) {
    return new InMemoryDemoCatalogAdapter();
  }
  return new HttpCatalogRepository(serverHttpClient);
}

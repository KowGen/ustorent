import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { ICatalogRepository } from "../ports/catalog-repository";
import {
  CatalogSearchQuerySchema,
  type CatalogSearchQuery,
  type ListingKindFilter,
} from "../schemas/catalog";

export const catalogQueryKeys = {
  all: ["catalog"] as const,
  categories: (kind: ListingKindFilter = "all") =>
    [...catalogQueryKeys.all, "categories", kind] as const,
  listingsRoot: () => [...catalogQueryKeys.all, "listings"] as const,
  listings: (query: Partial<CatalogSearchQuery>) => {
    const normalized = CatalogSearchQuerySchema.parse(query);
    return [...catalogQueryKeys.listingsRoot(), normalized] as const;
  },
  detailsRoot: () => [...catalogQueryKeys.all, "detail"] as const,
  detail: (slug: string) => [...catalogQueryKeys.detailsRoot(), slug] as const,
};

export function createCategoriesQueryOptions(
  repo: ICatalogRepository,
  kind: ListingKindFilter = "all"
) {
  return queryOptions({
    queryKey: catalogQueryKeys.categories(kind),
    queryFn: ({ signal }) => repo.getCategories(kind, signal),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function createListingsQueryOptions(
  repo: ICatalogRepository,
  query: Partial<CatalogSearchQuery>
) {
  const normalized = CatalogSearchQuerySchema.parse(query);
  return queryOptions({
    queryKey: catalogQueryKeys.listings(normalized),
    queryFn: ({ signal }) => repo.getListings(normalized, signal),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

export function createListingDetailQueryOptions(repo: ICatalogRepository, slug: string) {
  return queryOptions({
    queryKey: catalogQueryKeys.detail(slug),
    queryFn: ({ signal }) => repo.getListingBySlug(slug, signal),
    staleTime: 30 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

"use client";

import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ICatalogRepository } from "../ports/catalog-repository";
import type { IBookingRepository } from "../ports/booking-repository";
import type {
  BookingResponse,
  CatalogSearchQuery,
  CreateBookingRequest,
  ListingKindFilter,
} from "../schemas/catalog";
import { generateIdempotencyKey, type IdempotencyKey } from "../idempotency";
import { isConflictError, NetworkOfflineError, ProblemDetailsError } from "../problem-details";
import {
  catalogQueryKeys,
  createCategoriesQueryOptions,
  createListingDetailQueryOptions,
  createListingsQueryOptions,
} from "./catalog-query-options";

export function useCategoriesQuery(repo: ICatalogRepository, kind: ListingKindFilter = "all") {
  return useQuery(createCategoriesQueryOptions(repo, kind));
}

export function useListingsQuery(repo: ICatalogRepository, query: Partial<CatalogSearchQuery>) {
  return useQuery(createListingsQueryOptions(repo, query));
}

export function useListingDetailQuery(repo: ICatalogRepository, slug: string) {
  return useQuery(createListingDetailQueryOptions(repo, slug));
}

export interface UseCreateBookingMutationOptions {
  bookingRepo: IBookingRepository;
  listingSlug: string;
  onBookingSuccess?: (booking: BookingResponse) => void;
  onSlotConflict?: (conflictError: ProblemDetailsError) => void;
}

/**
 * Хук создания бронирования с Безопасной сделкой:
 * 1. Фиксирует один Idempotency-Key (UUID v4) на одну попытку оформления — при обрыве 3G-сети
 *    повторная отправка того же запроса не спишет деньги дважды.
 * 2. При получении 409 Conflict (пересечение дат) немедленно сбрасывает кеш карточки,
 *    подтягивая свежий календарь занятости, и генерирует новый ключ для выбора новых дат.
 */
export function useCreateBookingMutation(options: UseCreateBookingMutationOptions) {
  const queryClient = useQueryClient();
  const activeIdempotencyKeyRef = useRef<IdempotencyKey>(generateIdempotencyKey());
  const lastPayloadHashRef = useRef<string>("");

  return useMutation({
    mutationFn: async (payload: CreateBookingRequest) => {
      const payloadHash = JSON.stringify(payload);
      if (lastPayloadHashRef.current !== "" && lastPayloadHashRef.current !== payloadHash) {
        activeIdempotencyKeyRef.current = generateIdempotencyKey();
      }
      lastPayloadHashRef.current = payloadHash;

      return options.bookingRepo.createBooking(payload, activeIdempotencyKeyRef.current);
    },
    retry: (failureCount, error) => {
      if (error instanceof NetworkOfflineError) {
        return failureCount < 2;
      }
      return false;
    },
    onSuccess: async (booking) => {
      activeIdempotencyKeyRef.current = generateIdempotencyKey();
      lastPayloadHashRef.current = "";
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogQueryKeys.detail(options.listingSlug) }),
        queryClient.invalidateQueries({ queryKey: catalogQueryKeys.listingsRoot() }),
      ]);
      options.onBookingSuccess?.(booking);
    },
    onError: async (error) => {
      if (isConflictError(error)) {
        activeIdempotencyKeyRef.current = generateIdempotencyKey();
        lastPayloadHashRef.current = "";
        await queryClient.invalidateQueries({
          queryKey: catalogQueryKeys.detail(options.listingSlug),
        });
        options.onSlotConflict?.(error);
      }
    },
  });
}

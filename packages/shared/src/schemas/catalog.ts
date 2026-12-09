import { z } from "zod";
import type { components } from "@ustorent/api-contract";
import { GeoPointSchema, KyrgyzCityCodeSchema } from "../geo";
import { CurrencyCodeSchema, MoneySchema, PriceRateSchema, PricingUnitSchema } from "../money";
import { BookedSlotUtcSchema, UtcIsoDateTimeSchema } from "../datetime";

export type ListingKind = components["schemas"]["ListingKind"];
export type ListingKindFilter = components["schemas"]["ListingKindFilter"];
export type ListingSort = components["schemas"]["ListingSort"];
export type ListingCard = components["schemas"]["ListingCard"];
export type ListingDetail = components["schemas"]["ListingDetail"];
export type ListingPageResponse = components["schemas"]["ListingPageResponse"];
export type ListingDetailResponse = components["schemas"]["ListingDetailResponse"];
export type CategoryListResponse = components["schemas"]["CategoryListResponse"];
export type CreateBookingRequest = components["schemas"]["CreateBookingRequest"];
export type BookingResponse = components["schemas"]["BookingResponse"];
export type EscrowStatus = components["schemas"]["EscrowStatus"];

export const ListingKindSchema = z.enum(["equipment", "service"]);
export const ListingKindFilterSchema = z.enum(["all", "equipment", "service"]);
export const ListingSortSchema = z.enum(["popular", "price_asc", "price_desc", "rating_desc"]);

export const CategoryAttributeFieldSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["number", "enum", "boolean", "text"]),
  unit: z.string().optional(),
  filterable: z.boolean(),
  showOnCard: z.boolean(),
  min: z.number().optional(),
  max: z.number().optional(),
  options: z
    .array(
      z.object({
        value: z.string(),
        label: z.string(),
      })
    )
    .optional(),
});

export const CategorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  kind: ListingKindSchema,
  iconName: z.string().min(1),
  listingCount: z.number().int().nonnegative(),
  attributeSchema: z.array(CategoryAttributeFieldSchema),
});

export const CategoryListResponseSchema = z.object({
  items: z.array(CategorySchema),
});

export const OwnerSummarySchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  isVerifiedKyc: z.boolean(),
  completedDealsCount: z.number().int().nonnegative(),
  responseMinutes: z.number().int().positive(),
});

export const ListingCardSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  kind: ListingKindSchema,
  categorySlug: z.string().min(1),
  categoryName: z.string().min(1),
  title: z.string().min(3),
  shortDescription: z.string().min(5),
  city: KyrgyzCityCodeSchema,
  district: z.string().min(1),
  location: GeoPointSchema,
  primaryRate: PriceRateSchema,
  secondaryRates: z.array(PriceRateSchema),
  deposit: z
    .object({
      amount: z.number().int().nonnegative(),
      currency: CurrencyCodeSchema,
    })
    .nullable(),
  operatorIncluded: z.boolean(),
  safeDealAvailable: z.boolean(),
  photoInspectionRequired: z.boolean(),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),
  coverImageUrl: z.string().url(),
  attributes: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  owner: OwnerSummarySchema,
  nextAvailableAtUtc: UtcIsoDateTimeSchema,
  updatedAtUtc: UtcIsoDateTimeSchema,
});

export const ListingDetailSchema = ListingCardSchema.extend({
  fullDescription: z.string().min(10),
  galleryUrls: z.array(z.string().url()),
  serviceFeeBps: z.number().int().min(0).max(5000),
  bookedSlotsUtc: z.array(BookedSlotUtcSchema),
});

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const ListingPageResponseSchema = z.object({
  items: z.array(ListingCardSchema),
  meta: PaginationMetaSchema,
});

export const ListingDetailResponseSchema = z.object({
  item: ListingDetailSchema,
  category: CategorySchema,
});

export const CatalogSearchQuerySchema = z.object({
  kind: ListingKindFilterSchema.default("all"),
  categorySlug: z.string().optional(),
  city: KyrgyzCityCodeSchema.optional(),
  q: z.string().trim().max(120).optional(),
  onlySafeDeal: z.boolean().optional(),
  noDeposit: z.boolean().optional(),
  withOperator: z.boolean().optional(),
  attrs: z.string().optional(),
  sort: ListingSortSchema.default("popular"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export type CatalogSearchQuery = z.infer<typeof CatalogSearchQuerySchema>;

export const CreateBookingRequestSchema = z
  .object({
    listingId: z.string().min(1),
    pricingUnit: PricingUnitSchema,
    unitsCount: z.number().int().min(1).max(90),
    startAtUtc: UtcIsoDateTimeSchema,
    endAtUtc: UtcIsoDateTimeSchema,
    customerComment: z.string().max(500).optional(),
  })
  .refine((data) => Date.parse(data.endAtUtc) > Date.parse(data.startAtUtc), {
    message: "Дата завершения должна быть позже даты начала аренды",
    path: ["endAtUtc"],
  });

export const BookingResponseSchema = z.object({
  bookingId: z.string().min(1),
  listingId: z.string().min(1),
  escrowStatus: z.enum(["Created", "Frozen", "InProgress", "Completed", "Disputed"]),
  startAtUtc: UtcIsoDateTimeSchema,
  endAtUtc: UtcIsoDateTimeSchema,
  rentalSubtotal: MoneySchema,
  depositAmount: MoneySchema,
  platformCommission: MoneySchema,
  totalFrozenInEscrow: MoneySchema,
  createdAtUtc: UtcIsoDateTimeSchema,
});

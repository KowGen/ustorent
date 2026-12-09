import { create } from "zustand";
import type { KyrgyzCityCode } from "../geo";
import type { PolymorphicAttributesMap } from "../polymorphic-attributes";
import type { ListingKindFilter, ListingSort } from "../schemas/catalog";

export interface CatalogFilterState {
  kind: ListingKindFilter;
  categorySlug: string | undefined;
  city: KyrgyzCityCode | undefined;
  searchQuery: string;
  onlySafeDeal: boolean;
  noDeposit: boolean;
  withOperator: boolean;
  sort: ListingSort;
  attributeFilters: PolymorphicAttributesMap;
  isMobileFilterDrawerOpen: boolean;

  setKind: (kind: ListingKindFilter) => void;
  setCategorySlug: (slug: string | undefined) => void;
  setCity: (city: KyrgyzCityCode | undefined) => void;
  setSearchQuery: (q: string) => void;
  setOnlySafeDeal: (enabled: boolean) => void;
  setNoDeposit: (enabled: boolean) => void;
  setWithOperator: (enabled: boolean) => void;
  setSort: (sort: ListingSort) => void;
  setAttributeFilter: (key: string, value: string | number | boolean | undefined) => void;
  resetAllFilters: () => void;
  setMobileFilterDrawerOpen: (open: boolean) => void;
}

export const useCatalogFilterStore = create<CatalogFilterState>((set) => ({
  kind: "all",
  categorySlug: undefined,
  city: undefined,
  searchQuery: "",
  onlySafeDeal: false,
  noDeposit: false,
  withOperator: false,
  sort: "popular",
  attributeFilters: {},
  isMobileFilterDrawerOpen: false,

  setKind: (kind) =>
    set(() => ({
      kind,
      categorySlug: undefined,
      attributeFilters: {},
      withOperator: kind === "service" ? false : false,
    })),

  setCategorySlug: (categorySlug) =>
    set(() => ({
      categorySlug,
      attributeFilters: {},
    })),

  setCity: (city) => set({ city }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setOnlySafeDeal: (onlySafeDeal) => set({ onlySafeDeal }),
  setNoDeposit: (noDeposit) => set({ noDeposit }),
  setWithOperator: (withOperator) => set({ withOperator }),
  setSort: (sort) => set({ sort }),

  setAttributeFilter: (key, value) =>
    set((state) => {
      const next: PolymorphicAttributesMap = { ...state.attributeFilters };
      if (value === undefined || value === "" || value === false) {
        delete next[key];
      } else {
        next[key] = value;
      }
      return { attributeFilters: next };
    }),

  resetAllFilters: () =>
    set({
      kind: "all",
      categorySlug: undefined,
      city: undefined,
      searchQuery: "",
      onlySafeDeal: false,
      noDeposit: false,
      withOperator: false,
      sort: "popular",
      attributeFilters: {},
    }),

  setMobileFilterDrawerOpen: (isMobileFilterDrawerOpen) => set({ isMobileFilterDrawerOpen }),
}));

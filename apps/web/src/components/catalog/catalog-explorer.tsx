"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  KYRGYZ_CITIES,
  parseSerializedAttributeFilters,
  serializeAttributeFilters,
  toUserFriendlyErrorMessage,
  useCatalogFilterStore,
  useCategoriesQuery,
  useListingsQuery,
  type CatalogSearchQuery,
  type KyrgyzCityCode,
  type ListingKindFilter,
  type ListingSort,
} from "@ustorent/shared";
import { browserCatalogRepository } from "@/lib/api-adapters";
import { Button } from "@/components/ui/button";
import { ListingCardItem } from "./listing-card";
import { DynamicAttributeFilters } from "./dynamic-attribute-filters";

export interface CatalogExplorerProps {
  initialQuery: CatalogSearchQuery;
}

const KIND_TABS: readonly {
  value: ListingKindFilter;
  label: string;
  subtitle: string;
}[] = [
  { value: "all", label: "Всё сразу", subtitle: "Техника и мастера" },
  { value: "equipment", label: "Техника и инструмент", subtitle: "От болгарки до трактора" },
  { value: "service", label: "Услуги мастеров", subtitle: "Сварщики, электрики и др." },
] as const;

export function CatalogExplorer({ initialQuery }: CatalogExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();

  const store = useCatalogFilterStore();

  // Инициализируем клиентский UI-стор из SSR URL-параметров при первом рендере
  useEffect(() => {
    useCatalogFilterStore.setState({
      kind: initialQuery.kind,
      categorySlug: initialQuery.categorySlug,
      city: initialQuery.city,
      searchQuery: initialQuery.q ?? "",
      onlySafeDeal: initialQuery.onlySafeDeal ?? false,
      noDeposit: initialQuery.noDeposit ?? false,
      withOperator: initialQuery.withOperator ?? false,
      sort: initialQuery.sort,
      attributeFilters: parseSerializedAttributeFilters(initialQuery.attrs),
    });
  }, [
    initialQuery.attrs,
    initialQuery.categorySlug,
    initialQuery.city,
    initialQuery.kind,
    initialQuery.noDeposit,
    initialQuery.onlySafeDeal,
    initialQuery.q,
    initialQuery.sort,
    initialQuery.withOperator,
  ]);

  const serializedAttrs = useMemo(
    () => serializeAttributeFilters(store.attributeFilters),
    [store.attributeFilters]
  );

  const activeQuery: Partial<CatalogSearchQuery> = useMemo(
    () => ({
      kind: store.kind,
      categorySlug: store.categorySlug,
      city: store.city,
      q: store.searchQuery.trim() || undefined,
      onlySafeDeal: store.onlySafeDeal || undefined,
      noDeposit: store.noDeposit || undefined,
      withOperator: store.withOperator || undefined,
      attrs: serializedAttrs,
      sort: store.sort,
      page: 1,
      pageSize: 12,
    }),
    [
      serializedAttrs,
      store.categorySlug,
      store.city,
      store.kind,
      store.noDeposit,
      store.onlySafeDeal,
      store.searchQuery,
      store.sort,
      store.withOperator,
    ]
  );

  // Синхронизируем выбранные фильтры с адресной строкой для SEO и шеринга ссылок в WhatsApp/Telegram
  useEffect(() => {
    const params = new URLSearchParams();
    if (store.kind !== "all") params.set("kind", store.kind);
    if (store.categorySlug) params.set("categorySlug", store.categorySlug);
    if (store.city) params.set("city", store.city);
    if (store.searchQuery.trim()) params.set("q", store.searchQuery.trim());
    if (store.onlySafeDeal) params.set("onlySafeDeal", "true");
    if (store.noDeposit) params.set("noDeposit", "true");
    if (store.withOperator) params.set("withOperator", "true");
    if (serializedAttrs) params.set("attrs", serializedAttrs);
    if (store.sort !== "popular") params.set("sort", store.sort);

    const qs = params.toString();
    const targetUrl = qs.length > 0 ? `${pathname}?${qs}` : pathname;
    router.replace(targetUrl, { scroll: false });
  }, [
    pathname,
    router,
    serializedAttrs,
    store.categorySlug,
    store.city,
    store.kind,
    store.noDeposit,
    store.onlySafeDeal,
    store.searchQuery,
    store.sort,
    store.withOperator,
  ]);

  const categoriesQuery = useCategoriesQuery(browserCatalogRepository, "all");
  const listingsQuery = useListingsQuery(browserCatalogRepository, activeQuery);

  const allCategories = categoriesQuery.data?.items ?? [];
  const visibleCategories = useMemo(
    () =>
      store.kind === "all"
        ? allCategories
        : allCategories.filter((cat) => cat.kind === store.kind),
    [allCategories, store.kind]
  );

  const selectedCategory = useMemo(
    () => allCategories.find((cat) => cat.slug === store.categorySlug),
    [allCategories, store.categorySlug]
  );

  const categoriesBySlug = useMemo(() => {
    const map = new Map<string, (typeof allCategories)[number]>();
    for (const cat of allCategories) {
      map.set(cat.slug, cat);
    }
    return map;
  }, [allCategories]);

  return (
    <div className="space-y-6">
      {/* Главный переключатель витрины (Вариант 2А: Всё / Техника и инструмент / Мастера) */}
      <div
        role="tablist"
        aria-label="Тип каталога"
        className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:grid-cols-3"
      >
        {KIND_TABS.map((tab) => {
          const isActive = store.kind === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => store.setKind(tab.value)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isActive ? "bg-amber-500 text-slate-950" : "bg-slate-100 text-slate-700"
                }`}
              >
                {tab.value === "equipment" ? (
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                ) : tab.value === "service" ? (
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div>
                <div className="text-sm font-bold">{tab.label}</div>
                <div className={`text-xs ${isActive ? "text-slate-300" : "text-slate-500"}`}>
                  {tab.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Поиск + Выбор города КР + Сортировка */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="catalog-search" className="sr-only">
              Поиск техники, инструмента или мастера
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={store.searchQuery}
              onChange={(e) => store.setSearchQuery(e.target.value)}
              placeholder="Например: сварка, экскаватор JCB, болгарка, газонокосилка..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-600/20"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="catalog-city" className="sr-only">
              Город в Кыргызстане
            </label>
            <select
              id="catalog-city"
              value={store.city ?? ""}
              onChange={(e) =>
                store.setCity(
                  e.target.value === "" ? undefined : (e.target.value as KyrgyzCityCode)
                )
              }
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
            >
              <option value="">Весь Кыргызстан</option>
              {KYRGYZ_CITIES.map((city) => (
                <option key={city.code} value={city.code}>
                  г. {city.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="catalog-sort" className="sr-only">
              Сортировка
            </label>
            <select
              id="catalog-sort"
              value={store.sort}
              onChange={(e) => store.setSort(e.target.value as ListingSort)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
            >
              <option value="popular">По популярности</option>
              <option value="rating_desc">Сначала с высоким рейтингом</option>
              <option value="price_asc">Сначала дешевле (сом)</option>
              <option value="price_desc">Сначала дороже (сом)</option>
            </select>
          </div>
        </div>

        {/* Быстрые фильтры (Безопасная сделка, Без залога, С оператором) */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => store.setOnlySafeDeal(!store.onlySafeDeal)}
            aria-pressed={store.onlySafeDeal}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              store.onlySafeDeal
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Безопасная сделка
          </button>

          {store.kind !== "service" && (
            <>
              <button
                type="button"
                onClick={() => store.setNoDeposit(!store.noDeposit)}
                aria-pressed={store.noDeposit}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  store.noDeposit
                    ? "border-teal-700 bg-teal-700 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300"
                }`}
              >
                Без залога
              </button>

              <button
                type="button"
                onClick={() => store.setWithOperator(!store.withOperator)}
                aria-pressed={store.withOperator}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  store.withOperator
                    ? "border-indigo-700 bg-indigo-700 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
                }`}
              >
                С оператором / водителем
              </button>
            </>
          )}

          {/* Чипы рубрик */}
          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" aria-hidden="true" />
          {visibleCategories.map((cat) => {
            const active = store.categorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => store.setCategorySlug(active ? undefined : cat.slug)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-amber-300"
                }`}
              >
                {cat.name}
              </button>
            );
          })}

          {(store.kind !== "all" ||
            store.categorySlug !== undefined ||
            store.city !== undefined ||
            store.searchQuery.length > 0 ||
            store.onlySafeDeal ||
            store.noDeposit ||
            store.withOperator ||
            Object.keys(store.attributeFilters).length > 0) && (
            <button
              type="button"
              onClick={() => store.resetAllFilters()}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Сбросить всё
            </button>
          )}
        </div>
      </div>

      {/* Динамические полиморфные фильтры выбранной категории */}
      {selectedCategory && (
        <DynamicAttributeFilters
          category={selectedCategory}
          values={store.attributeFilters}
          onChange={store.setAttributeFilter}
        />
      )}

      {/* Статусная строка результатов */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">
          {listingsQuery.isFetching && !listingsQuery.isLoading ? (
            <span className="text-amber-700">Обновляем предложения...</span>
          ) : (
            <>
              Найдено предложений:{" "}
              <strong className="text-slate-900">
                {listingsQuery.data?.meta.totalItems ?? 0}
              </strong>
            </>
          )}
        </p>
      </div>

      {/* Состояние 1: Ошибка сети / RFC 9457 */}
      {listingsQuery.isError && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-red-900">Не удалось обновить каталог</h3>
              <p className="mt-0.5 text-sm text-red-800">
                {toUserFriendlyErrorMessage(listingsQuery.error)}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void listingsQuery.refetch()}>
            Повторить попытку
          </Button>
        </div>
      )}

      {/* Состояние 2: Первичная загрузка (Скелетон) */}
      {listingsQuery.isLoading && (
        <div
          aria-busy="true"
          aria-label="Загрузка предложений"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="mb-4 h-44 rounded-xl bg-slate-200" />
              <div className="mb-2 h-4 w-2/3 rounded bg-slate-200" />
              <div className="mb-4 h-4 w-full rounded bg-slate-100" />
              <div className="mt-auto h-10 w-full rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {/* Состояние 3: Пустой результат */}
      {!listingsQuery.isLoading &&
        !listingsQuery.isError &&
        (listingsQuery.data?.items.length ?? 0) === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h3 className="text-lg font-bold text-slate-900">
              По выбранным фильтрам пока нет свободной техники или мастеров
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              Попробуйте убрать часть ограничений или посмотреть предложения по всему Кыргызстану.
            </p>
            <div className="mt-5">
              <Button variant="primary" onClick={() => store.resetAllFilters()}>
                Показать все предложения
              </Button>
            </div>
          </div>
        )}

      {/* Состояние 4: Успешная сетка карточек */}
      {!listingsQuery.isLoading && (listingsQuery.data?.items.length ?? 0) > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listingsQuery.data?.items.map((item) => (
            <ListingCardItem
              key={item.id}
              listing={item}
              category={categoriesBySlug.get(item.categorySlug)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

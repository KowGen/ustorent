import { useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  KYRGYZ_CITIES,
  serializeAttributeFilters,
  toUserFriendlyErrorMessage,
  useCatalogFilterStore,
  useCategoriesQuery,
  useListingsQuery,
  type ListingKindFilter,
} from "@ustorent/shared";
import { mobileCatalogRepository } from "../src/adapters/mobile-api";
import { MobileListingCard } from "../src/components/MobileListingCard";

const MOBILE_TABS: readonly { value: ListingKindFilter; label: string }[] = [
  { value: "all", label: "Всё" },
  { value: "equipment", label: "Техника" },
  { value: "service", label: "Мастера" },
] as const;

export default function MobileCatalogScreen() {
  const router = useRouter();
  const store = useCatalogFilterStore();

  const queryParams = useMemo(
    () => ({
      kind: store.kind,
      categorySlug: store.categorySlug,
      city: store.city,
      q: store.searchQuery.trim() || undefined,
      onlySafeDeal: store.onlySafeDeal || undefined,
      noDeposit: store.noDeposit || undefined,
      withOperator: store.withOperator || undefined,
      attrs: serializeAttributeFilters(store.attributeFilters),
      sort: store.sort,
      page: 1,
      pageSize: 20,
    }),
    [
      store.attributeFilters,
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

  const categoriesQuery = useCategoriesQuery(mobileCatalogRepository, "all");
  const listingsQuery = useListingsQuery(mobileCatalogRepository, queryParams);

  const categoriesMap = useMemo(() => {
    const map = new Map<string, NonNullable<typeof categoriesQuery.data>["items"][number]>();
    for (const item of categoriesQuery.data?.items ?? []) {
      map.set(item.slug, item);
    }
    return map;
  }, [categoriesQuery.data]);

  return (
    <View className="flex-1 bg-slate-50 px-4 pt-3">
      {/* Переключатель витрины (Вариант 2А: Всё / Техника / Мастера) */}
      <View className="mb-3 flex-row rounded-xl bg-slate-200 p-1">
        {MOBILE_TABS.map((tab) => {
          const active = store.kind === tab.value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => store.setKind(tab.value)}
              className={`flex-1 items-center rounded-lg py-2 ${
                active ? "bg-slate-900" : "bg-transparent"
              }`}
            >
              <Text className={`text-xs font-bold ${active ? "text-white" : "text-slate-700"}`}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Поле поиска */}
      <TextInput
        value={store.searchQuery}
        onChangeText={store.setSearchQuery}
        placeholder="Поиск: сварка, экскаватор, болгарка..."
        placeholderTextColor="#94a3b8"
        className="mb-3 h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
      />

      {/* Быстрый выбор города КР */}
      <View className="mb-3 flex-row flex-wrap gap-1.5">
        <Pressable
          onPress={() => store.setCity(undefined)}
          className={`rounded-full px-3 py-1.5 ${
            store.city === undefined ? "bg-amber-600" : "bg-white border border-slate-200"
          }`}
        >
          <Text
            className={`text-xs font-semibold ${
              store.city === undefined ? "text-white" : "text-slate-700"
            }`}
          >
            Весь КР
          </Text>
        </Pressable>

        {KYRGYZ_CITIES.slice(0, 3).map((city) => {
          const active = store.city === city.code;
          return (
            <Pressable
              key={city.code}
              onPress={() => store.setCity(active ? undefined : city.code)}
              className={`rounded-full px-3 py-1.5 ${
                active ? "bg-amber-600" : "bg-white border border-slate-200"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${active ? "text-white" : "text-slate-700"}`}
              >
                {city.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Плашка ошибки связи / работы из кеша на стройплощадке */}
      {listingsQuery.isError && (
        <View className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <Text className="text-xs font-bold text-amber-950">
            Слабый интернет на объекте
          </Text>
          <Text className="mt-0.5 text-xs text-amber-900">
            {toUserFriendlyErrorMessage(listingsQuery.error)}
          </Text>
          <Pressable
            onPress={() => void listingsQuery.refetch()}
            className="mt-2 self-start rounded-lg bg-amber-600 px-3 py-1.5"
          >
            <Text className="text-xs font-bold text-white">Обновить</Text>
          </Pressable>
        </View>
      )}

      {listingsQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#d97706" />
          <Text className="mt-2 text-xs text-slate-500">Загружаем предложения в сомах...</Text>
        </View>
      ) : (
        <FlatList
          data={listingsQuery.data?.items ?? []}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={listingsQuery.isRefetching}
              onRefresh={() => void listingsQuery.refetch()}
            />
          }
          renderItem={({ item }) => (
            <MobileListingCard
              listing={item}
              category={categoriesMap.get(item.categorySlug)}
              onPress={(slug) => router.push(`/listings/${slug}`)}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-14">
              <Text className="text-base font-bold text-slate-900">
                Ничего не найдено
              </Text>
              <Pressable
                onPress={() => store.resetAllFilters()}
                className="mt-3 rounded-xl bg-amber-600 px-4 py-2.5"
              >
                <Text className="text-xs font-bold text-white">Сбросить фильтры</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

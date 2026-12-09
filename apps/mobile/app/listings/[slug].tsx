import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  calculateSafeDealBreakdown,
  formatMoney,
  formatSingleAttributeValue,
  getCityLabel,
  PRICING_UNIT_LABELS,
  toUserFriendlyErrorMessage,
  useCreateBookingMutation,
  useListingDetailQuery,
} from "@ustorent/shared";
import {
  mobileBookingRepository,
  mobileCatalogRepository,
} from "../../src/adapters/mobile-api";

export default function MobileListingDetailScreen() {
  const params = useLocalSearchParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const detailQuery = useListingDetailQuery(mobileCatalogRepository, slug);

  const bookingMutation = useCreateBookingMutation({
    bookingRepo: mobileBookingRepository,
    listingSlug: slug,
    onBookingSuccess: (booking) => {
      Alert.alert(
        "Безопасная сделка оформлена",
        `Номер брони: ${booking.bookingId}\nЗаморожено на эскроу: ${formatMoney(booking.totalFrozenInEscrow)}`
      );
    },
    onSlotConflict: (conflictErr) => {
      Alert.alert("Даты уже заняты (409)", toUserFriendlyErrorMessage(conflictErr));
    },
  });

  if (detailQuery.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#d97706" />
      </View>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-6">
        <Text className="text-center text-sm text-red-800">
          {toUserFriendlyErrorMessage(detailQuery.error)}
        </Text>
      </View>
    );
  }

  const { item, category } = detailQuery.data;
  const breakdown = calculateSafeDealBreakdown({
    unitPrice: item.primaryRate.price,
    unitsCount: 1,
    deposit: item.deposit,
    serviceFeeBps: item.serviceFeeBps,
  });

  return (
    <ScrollView className="flex-1 bg-slate-50 p-4">
      <View className="rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="text-xs font-bold text-amber-700">{category.name}</Text>
        <Text className="mt-1 text-xl font-extrabold text-slate-900">{item.title}</Text>
        <Text className="mt-1 text-xs text-slate-500">
          г. {getCityLabel(item.city)}, {item.district}
        </Text>

        <Text className="mt-3 text-sm text-slate-700">{item.fullDescription}</Text>

        {/* Полиморфные характеристики */}
        <View className="mt-4 gap-2">
          {category.attributeSchema.map((field) => {
            const val = item.attributes[field.key];
            if (val === undefined) return null;
            return (
              <View
                key={field.key}
                className="flex-row justify-between rounded-xl bg-slate-50 px-3 py-2"
              >
                <Text className="text-xs text-slate-600">{field.label}</Text>
                <Text className="text-xs font-bold text-slate-900">
                  {formatSingleAttributeValue(field, val)}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Блок Безопасной сделки */}
        <View className="mt-5 rounded-xl bg-emerald-50 p-4">
          <Text className="text-xs font-bold text-emerald-900">
            Расчёт Безопасной сделки (1 {PRICING_UNIT_LABELS[item.primaryRate.unit]})
          </Text>
          <Text className="mt-1 text-sm text-emerald-950">
            Тариф: {formatMoney(breakdown.rentalSubtotal)}
          </Text>
          <Text className="mt-0.5 text-sm text-emerald-950">
            Залог:{" "}
            {breakdown.depositAmount.amount === 0
              ? "Без залога"
              : formatMoney(breakdown.depositAmount)}
          </Text>
          <Text className="mt-1 text-base font-extrabold text-emerald-950">
            Итого к резерву: {formatMoney(breakdown.totalFrozenInEscrow)}
          </Text>
        </View>

        <Pressable
          disabled={bookingMutation.isPending}
          onPress={() =>
            bookingMutation.mutate({
              listingId: item.id,
              pricingUnit: item.primaryRate.unit,
              unitsCount: 1,
              startAtUtc: "2026-12-15T03:00:00Z",
              endAtUtc: "2026-12-15T11:00:00Z",
            })
          }
          className="mt-4 items-center rounded-xl bg-amber-600 py-3.5"
        >
          <Text className="text-sm font-bold text-white">
            {bookingMutation.isPending
              ? "Отправляем с Idempotency-Key..."
              : "Оформить Безопасную сделку"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

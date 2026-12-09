import { Image, Pressable, Text, View } from "react-native";
import {
  formatCardHighlightAttributes,
  formatMoney,
  getCityLabel,
  PRICING_UNIT_SHORT_LABELS,
  type Category,
  type ListingCard,
} from "@ustorent/shared";

export interface MobileListingCardProps {
  listing: ListingCard;
  category: Category | undefined;
  onPress: (slug: string) => void;
}

export function MobileListingCard({ listing, category, onPress }: MobileListingCardProps) {
  const highlights = category
    ? formatCardHighlightAttributes(category.attributeSchema, listing.attributes)
    : [];

  return (
    <Pressable
      onPress={() => onPress(listing.slug)}
      accessibilityRole="button"
      accessibilityLabel={listing.title}
      className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <Image
        source={{ uri: listing.coverImageUrl }}
        className="h-44 w-full bg-slate-200"
        resizeMode="cover"
      />

      <View className="p-4">
        <View className="mb-2 flex-row flex-wrap items-center gap-1.5">
          <View
            className={`rounded-full px-2.5 py-1 ${
              listing.kind === "equipment" ? "bg-slate-900" : "bg-amber-600"
            }`}
          >
            <Text className="text-xs font-bold text-white">
              {listing.kind === "equipment" ? "Техника" : "Мастер"}
            </Text>
          </View>

          {listing.safeDealAvailable && (
            <View className="rounded-full bg-emerald-100 px-2.5 py-1">
              <Text className="text-xs font-bold text-emerald-800">Безопасная сделка</Text>
            </View>
          )}

          {listing.kind === "equipment" && (
            <View className="rounded-full bg-slate-100 px-2.5 py-1">
              <Text className="text-xs font-semibold text-slate-800">
                {listing.deposit === null
                  ? "Без залога"
                  : `Залог: ${formatMoney(listing.deposit)}`}
              </Text>
            </View>
          )}

          {listing.operatorIncluded && (
            <View className="rounded-full bg-indigo-100 px-2.5 py-1">
              <Text className="text-xs font-semibold text-indigo-800">С оператором</Text>
            </View>
          )}
        </View>

        <Text className="text-xs font-medium text-slate-500">
          г. {getCityLabel(listing.city)} · ★ {listing.rating.toFixed(2)} ({listing.reviewCount})
        </Text>

        <Text className="mt-1 text-base font-bold text-slate-900" numberOfLines={2}>
          {listing.title}
        </Text>

        {highlights.length > 0 && (
          <View className="mt-2.5 flex-row flex-wrap gap-1.5">
            {highlights.slice(0, 3).map((attr) => (
              <View key={attr.key} className="rounded-lg bg-slate-100 px-2 py-1">
                <Text className="text-xs text-slate-700">
                  {attr.label}: <Text className="font-bold">{attr.formattedValue}</Text>
                </Text>
              </View>
            ))}
          </View>
        )}

        <View className="mt-3 flex-row items-baseline justify-between border-t border-slate-100 pt-3">
          <Text className="text-lg font-extrabold text-slate-900">
            {formatMoney(listing.primaryRate.price)}
            <Text className="text-xs font-normal text-slate-500">
              {" "}
              / {PRICING_UNIT_SHORT_LABELS[listing.primaryRate.unit]}
            </Text>
          </Text>
          <Text className="text-xs font-semibold text-amber-700">Открыть →</Text>
        </View>
      </View>
    </Pressable>
  );
}

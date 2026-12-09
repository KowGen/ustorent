import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  formatCardHighlightAttributes,
  formatMoney,
  formatPriceRate,
  formatUtcForDisplay,
  getCityLabel,
  PRICING_UNIT_SHORT_LABELS,
  type Category,
  type ListingCard,
} from "@ustorent/shared";
import { Badge } from "@/components/ui/badge";

export interface ListingCardItemProps {
  listing: ListingCard;
  category: Category | undefined;
}

export function ListingCardItem({ listing, category }: ListingCardItemProps) {
  const highlights = category
    ? formatCardHighlightAttributes(category.attributeSchema, listing.attributes)
    : [];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md">
      <Link
        href={`/listings/${listing.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
      >
        <img
          src={listing.coverImageUrl}
          alt={listing.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
              listing.kind === "equipment"
                ? "bg-slate-900/90 text-white"
                : "bg-amber-600/95 text-white"
            }`}
          >
            {listing.kind === "equipment" ? (
              <>
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Техника и инструмент
              </>
            ) : (
              <>
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Услуги мастера
              </>
            )}
          </span>

          {listing.safeDealAvailable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Безопасная сделка
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 truncate font-medium">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            {getCityLabel(listing.city)} · {listing.district}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-slate-800">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            {listing.rating.toFixed(2)}
            <span className="font-normal text-slate-500">({listing.reviewCount})</span>
          </span>
        </div>

        <Link
          href={`/listings/${listing.slug}`}
          className="mb-2 line-clamp-2 text-base font-bold text-slate-900 transition-colors group-hover:text-amber-700 focus-visible:outline-none focus-visible:underline"
        >
          {listing.title}
        </Link>

        <p className="mb-3 line-clamp-2 text-sm text-slate-600">{listing.shortDescription}</p>

        {/* Динамические полиморфные характеристики из JSON-схемы категории */}
        {highlights.length > 0 && (
          <dl className="mb-4 flex flex-wrap gap-1.5" aria-label="Ключевые характеристики">
            {highlights.slice(0, 3).map((attr) => (
              <div
                key={attr.key}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
              >
                <dt className="text-slate-500">{attr.label}:</dt>
                <dd className="font-semibold text-slate-900">{attr.formattedValue}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* Плашки залога и оператора (Вариант 3А) */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {listing.kind === "equipment" && (
            <>
              {listing.deposit === null ? (
                <Badge variant="depositFree">Без залога</Badge>
              ) : (
                <Badge variant="deposit">Залог: {formatMoney(listing.deposit)}</Badge>
              )}
            </>
          )}

          {listing.operatorIncluded && <Badge variant="operator">С оператором</Badge>}

          {listing.photoInspectionRequired && (
            <Badge variant="neutral">Фотофиксация до/после</Badge>
          )}
        </div>

        <div className="mt-auto border-t border-slate-100 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-lg font-extrabold text-slate-900">
                {formatMoney(listing.primaryRate.price)}
                <span className="text-xs font-medium text-slate-500">
                  {" "}
                  / {PRICING_UNIT_SHORT_LABELS[listing.primaryRate.unit]}
                </span>
              </div>
              {listing.secondaryRates[0] && (
                <div className="text-xs text-slate-500">
                  или {formatPriceRate(listing.secondaryRates[0])}
                </div>
              )}
            </div>

            <Link
              href={`/listings/${listing.slug}`}
              className="inline-flex h-9 items-center justify-center rounded-xl bg-amber-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
            >
              Подробнее
            </Link>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 truncate">
              {listing.owner.isVerifiedKyc && (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              )}
              <span className="truncate">{listing.owner.displayName}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
              Свободно: {formatUtcForDisplay(listing.nextAvailableAtUtc, "Asia/Bishkek", false)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

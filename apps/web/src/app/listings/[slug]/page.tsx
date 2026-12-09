import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  formatMoney,
  formatSingleAttributeValue,
  formatUtcForDisplay,
  getCityLabel,
  PRICING_UNIT_SHORT_LABELS,
  ProblemDetailsError,
} from "@ustorent/shared";
import { getServerCatalogRepository } from "@/lib/api-adapters";
import { webEnv } from "@/lib/env";
import { Badge } from "@/components/ui/badge";
import { SafeDealBookingWidget } from "@/components/catalog/safe-deal-booking-widget";

export const revalidate = 60;

type PageParams = Promise<{ slug: string }>;

export async function generateMetadata(props: { params: PageParams }): Promise<Metadata> {
  const { slug } = await props.params;
  const repo = getServerCatalogRepository();

  try {
    const { item } = await repo.getListingBySlug(slug);
    const priceText = `${formatMoney(item.primaryRate.price)} / ${PRICING_UNIT_SHORT_LABELS[item.primaryRate.unit]}`;
    const cityLabel = getCityLabel(item.city);

    return {
      title: `${item.title} — ${priceText} (${cityLabel})`,
      description: `${item.shortDescription} Город: ${cityLabel}. Оформление через Безопасную сделку UstoRent в сомах.`,
      openGraph: {
        title: `${item.title} — ${priceText}`,
        description: item.shortDescription,
        images: [item.coverImageUrl],
      },
    };
  } catch {
    return {
      title: "Объявление не найдено",
    };
  }
}

export default async function ListingDetailPage(props: { params: PageParams }) {
  const { slug } = await props.params;
  const repo = getServerCatalogRepository();

  let detailData;
  try {
    detailData = await repo.getListingBySlug(slug);
  } catch (err) {
    if (err instanceof ProblemDetailsError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const { item, category } = detailData;
  const somPriceMajor = Math.trunc(item.primaryRate.price.amount / 100);

  // Schema.org JSON-LD для высокой позиции карточки в Google и Яндексе
  const listingJsonLd = {
    "@context": "https://schema.org",
    "@type": item.kind === "equipment" ? "Product" : "Service",
    name: item.title,
    description: item.fullDescription,
    image: item.galleryUrls,
    url: `${webEnv.NEXT_PUBLIC_APP_URL}/listings/${item.slug}`,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: item.rating,
      reviewCount: item.reviewCount,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "KGS",
      price: somPriceMajor,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd) }}
      />

      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Назад в каталог
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Левая колонка: фото, полиморфные характеристики, правила потока */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="aspect-[16/9] w-full bg-slate-100">
              <img
                src={item.coverImageUrl}
                alt={item.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="default">{category.name}</Badge>
                {item.safeDealAvailable && (
                  <Badge variant="safeDeal">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Безопасная сделка
                  </Badge>
                )}
                {item.kind === "equipment" &&
                  (item.deposit === null ? (
                    <Badge variant="depositFree">Без залога</Badge>
                  ) : (
                    <Badge variant="deposit">Залог: {formatMoney(item.deposit)}</Badge>
                  ))}
                {item.operatorIncluded && <Badge variant="operator">С оператором</Badge>}
              </div>

              <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">{item.title}</h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  г. {getCityLabel(item.city)}, {item.district}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {item.rating.toFixed(2)} ({item.reviewCount} отзывов)
                </span>
              </div>

              <p className="mt-5 text-base leading-relaxed text-slate-700">
                {item.fullDescription}
              </p>
            </div>
          </div>

          {/* Полиморфная таблица характеристик рубрики */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Характеристики ({category.name})
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {category.attributeSchema.map((field) => {
                const rawValue = item.attributes[field.key];
                if (rawValue === undefined) {
                  return null;
                }
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm"
                  >
                    <dt className="text-slate-600">{field.label}</dt>
                    <dd className="font-bold text-slate-900">
                      {formatSingleAttributeValue(field, rawValue)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          {/* Специфика бизнес-потока: Аренда с фотофиксацией vs Статусная машина Услуги мастера */}
          <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950">
              {item.kind === "equipment" ? (
                <>
                  <Camera className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  Как проходит безопасная аренда техники
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  Этапы Безопасной сделки с мастером
                </>
              )}
            </h2>

            {item.kind === "equipment" ? (
              <ol className="mt-4 grid grid-cols-1 gap-3 text-sm text-emerald-900 sm:grid-cols-3">
                <li className="rounded-2xl bg-white p-4 shadow-sm">
                  <strong className="block text-emerald-950">1. Резерв слота</strong>
                  Оплата аренды и залог замораживаются на счёте платформы в сомах.
                </li>
                <li className="rounded-2xl bg-white p-4 shadow-sm">
                  <strong className="block text-emerald-950">2. Фотофиксация «До»</strong>
                  При передаче делаются 4 фото состояния напрямую в облако (работает даже при слабом
                  3G).
                </li>
                <li className="rounded-2xl bg-white p-4 shadow-sm">
                  <strong className="block text-emerald-950">3. Возврат и разморозка</strong>
                  После фото «После» залог мгновенно возвращается вам, а аренда уходит владельцу.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 grid grid-cols-1 gap-3 text-sm text-emerald-900 sm:grid-cols-4">
                <li className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <strong className="block text-emerald-950">1. Created</strong>
                  Заявка и смета согласованы.
                </li>
                <li className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <strong className="block text-emerald-950">2. Frozen (Эскроу)</strong>
                  Сумма заморожена в банке-партнёре.
                </li>
                <li className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <strong className="block text-emerald-950">3. InProgress</strong>
                  Мастер выполняет работу на объекте.
                </li>
                <li className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <strong className="block text-emerald-950">4. Completed</strong>
                  Вы принимаете работу — мастер получает выплату.
                </li>
              </ol>
            )}
          </section>

          {/* Информация об исполнителе + Занятые слоты календаря */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{item.owner.displayName}</h2>
                  {item.owner.isVerifiedKyc && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Паспорт проверен (KYC)
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Успешных сделок: <strong>{item.owner.completedDealsCount}</strong> · Среднее время
                  ответа: <strong>{item.owner.responseMinutes} мин</strong>
                </p>
              </div>
            </div>

            {item.bookedSlotsUtc.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Уже занятые окна в календаре (время г. Бишкек)
                </h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {item.bookedSlotsUtc.map((slot) => (
                    <li
                      key={`${slot.startAt}-${slot.endAt}`}
                      className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900"
                    >
                      {formatUtcForDisplay(slot.startAt)} — {formatUtcForDisplay(slot.endAt)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Правая колонка: Виджет расчёта и бронирования по Безопасной сделке */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-24">
            <SafeDealBookingWidget listing={item} />
          </div>
        </div>
      </div>
    </div>
  );
}

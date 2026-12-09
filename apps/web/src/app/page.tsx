import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { ShieldCheck, Sparkles } from "lucide-react";
import {
  CatalogSearchQuerySchema,
  createCategoriesQueryOptions,
  createListingsQueryOptions,
  getCityLabel,
  type CatalogSearchQuery,
} from "@ustorent/shared";
import { getServerCatalogRepository } from "@/lib/api-adapters";
import { getQueryClient } from "@/lib/query-client";
import { webEnv } from "@/lib/env";
import { CatalogExplorer } from "@/components/catalog/catalog-explorer";

export const revalidate = 60;

type RawSearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseCatalogSearchParams(
  raw: Record<string, string | string[] | undefined>
): CatalogSearchQuery {
  const candidate = {
    kind: firstParam(raw.kind),
    categorySlug: firstParam(raw.categorySlug),
    city: firstParam(raw.city),
    q: firstParam(raw.q),
    onlySafeDeal: firstParam(raw.onlySafeDeal) === "true" ? true : undefined,
    noDeposit: firstParam(raw.noDeposit) === "true" ? true : undefined,
    withOperator: firstParam(raw.withOperator) === "true" ? true : undefined,
    attrs: firstParam(raw.attrs),
    sort: firstParam(raw.sort),
    page: firstParam(raw.page),
    pageSize: firstParam(raw.pageSize),
  };

  const parsed = CatalogSearchQuerySchema.safeParse(candidate);
  return parsed.success ? parsed.data : CatalogSearchQuerySchema.parse({});
}

export async function generateMetadata(props: {
  searchParams: RawSearchParams;
}): Promise<Metadata> {
  const resolved = await props.searchParams;
  const query = parseCatalogSearchParams(resolved);

  const cityPart = query.city ? ` в г. ${getCityLabel(query.city)}` : " в Кыргызстане";
  const kindTitle =
    query.kind === "equipment"
      ? "Аренда спецтехники и строительного инструмента"
      : query.kind === "service"
        ? "Услуги проверенных сварщиков, электриков и мастеров"
        : "Аренда спецтехники, инструмента и услуги мастеров";

  return {
    title: `${kindTitle}${cityPart} — цены в сомах`,
    description: `${kindTitle}${cityPart}. Прозрачные тарифы за час, смену или сутки в сомах (KGS), залог под защитой «Безопасной сделки» и фотофиксация.`,
    alternates: {
      canonical: webEnv.NEXT_PUBLIC_APP_URL,
    },
  };
}

export default async function CatalogHomePage(props: { searchParams: RawSearchParams }) {
  const resolved = await props.searchParams;
  const initialQuery = parseCatalogSearchParams(resolved);

  const serverRepo = getServerCatalogRepository();
  const queryClient = getQueryClient();

  const [, listingsPage] = await Promise.all([
    queryClient.fetchQuery(createCategoriesQueryOptions(serverRepo, "all")),
    queryClient.fetchQuery(createListingsQueryOptions(serverRepo, initialQuery)),
  ]);

  // Структурированная микроразметка Schema.org для поисковиков Google и Яндекс
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Каталог аренды спецтехники, инструмента и мастеров UstoRent Кыргызстан",
    numberOfItems: listingsPage.meta.totalItems,
    itemListElement: listingsPage.items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${webEnv.NEXT_PUBLIC_APP_URL}/listings/${item.slug}`,
      name: item.title,
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />

      {/* Hero-секция для понятного входа клиента */}
      <section className="mb-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6 text-white shadow-md sm:p-8">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 border border-amber-400/30">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            От болгарки на сутки до экскаватора со сменой и сварщика с выездом
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
            Техника в аренду и проверенные мастера по всему Кыргызстану
          </h1>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            Честные цены в сомах за час, смену или сутки. Деньги и залог защищены на эскроу-счёте{" "}
            <strong className="text-white">«Безопасной сделки»</strong> до завершения работы или
            возврата инструмента.
          </p>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Защита залога и фотофиксация до/после
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Мастера с проверенным паспортом (KYC)
            </span>
          </div>
        </div>
      </section>

      <HydrationBoundary state={dehydrate(queryClient)}>
        <CatalogExplorer initialQuery={initialQuery} />
      </HydrationBoundary>
    </div>
  );
}

import { hasUtcSlotOverlap } from "../datetime";
import { calculateSafeDealBreakdown, somToTyiyn } from "../money";
import { parseSerializedAttributeFilters, type Category } from "../polymorphic-attributes";
import { ProblemDetailsError } from "../problem-details";
import {
  CatalogSearchQuerySchema,
  type BookingResponse,
  type CatalogSearchQuery,
  type CategoryListResponse,
  type CreateBookingRequest,
  type ListingDetail,
  type ListingDetailResponse,
  type ListingKindFilter,
  type ListingPageResponse,
} from "../schemas/catalog";

export const DEMO_CATEGORIES: readonly Category[] = [
  {
    id: "cat-excavators",
    slug: "excavators",
    name: "Экскаваторы и тракторы",
    kind: "equipment",
    iconName: "tractor",
    listingCount: 2,
    attributeSchema: [
      {
        key: "digDepthMeters",
        label: "Глубина копания",
        type: "number",
        unit: "м",
        min: 1,
        max: 10,
        filterable: true,
        showOnCard: true,
      },
      {
        key: "bucketVolumeM3",
        label: "Объём ковша",
        type: "number",
        unit: "м³",
        min: 0.1,
        max: 5,
        filterable: false,
        showOnCard: true,
      },
      {
        key: "chassisType",
        label: "Ходовая база",
        type: "enum",
        filterable: true,
        showOnCard: true,
        options: [
          { value: "wheeled", label: "Колёсный" },
          { value: "tracked", label: "Гусеничный" },
        ],
      },
      {
        key: "hydraulicHammer",
        label: "Гидромолот в комплекте",
        type: "boolean",
        filterable: true,
        showOnCard: false,
      },
    ],
  },
  {
    id: "cat-power-tools",
    slug: "power-tools",
    name: "Электроинструмент и стройоборудование",
    kind: "equipment",
    iconName: "wrench",
    listingCount: 3,
    attributeSchema: [
      {
        key: "powerWatts",
        label: "Мощность",
        type: "number",
        unit: "Вт",
        min: 500,
        max: 5000,
        filterable: true,
        showOnCard: true,
      },
      {
        key: "powerSupply",
        label: "Питание",
        type: "enum",
        filterable: true,
        showOnCard: true,
        options: [
          { value: "220v", label: "Сеть 220В" },
          { value: "battery", label: "Аккумулятор" },
          { value: "petrol", label: "Бензин" },
        ],
      },
      {
        key: "discDiameterMm",
        label: "Диаметр диска / оснастки",
        type: "number",
        unit: "мм",
        min: 115,
        max: 400,
        filterable: false,
        showOnCard: true,
      },
    ],
  },
  {
    id: "cat-welders",
    slug: "welders",
    name: "Сварщики и металлоконструкции",
    kind: "service",
    iconName: "flame",
    listingCount: 2,
    attributeSchema: [
      {
        key: "weldingType",
        label: "Основной вид сварки",
        type: "enum",
        filterable: true,
        showOnCard: true,
        options: [
          { value: "tig", label: "Аргон (TIG)" },
          { value: "mig", label: "Полуавтомат (MIG/MAG)" },
          { value: "mma", label: "Электродуговая (MMA)" },
        ],
      },
      {
        key: "experienceYears",
        label: "Стаж мастера",
        type: "number",
        unit: "лет",
        min: 1,
        max: 40,
        filterable: true,
        showOnCard: true,
      },
      {
        key: "hasOwnGenerator",
        label: "Свой генератор на выезд",
        type: "boolean",
        filterable: true,
        showOnCard: true,
      },
    ],
  },
  {
    id: "cat-electricians",
    slug: "electricians",
    name: "Электрики и монтаж щитов",
    kind: "service",
    iconName: "zap",
    listingCount: 1,
    attributeSchema: [
      {
        key: "voltageAccess",
        label: "Допуск по напряжению",
        type: "enum",
        filterable: true,
        showOnCard: true,
        options: [
          { value: "up_to_1000v", label: "До 1000В (дом / офис)" },
          { value: "over_1000v", label: "Свыше 1000В (промплощадки)" },
        ],
      },
      {
        key: "experienceYears",
        label: "Стаж мастера",
        type: "number",
        unit: "лет",
        min: 1,
        max: 40,
        filterable: true,
        showOnCard: true,
      },
    ],
  },
];

export const DEMO_LISTINGS: ListingDetail[] = [
  {
    id: "lst-jcb-3cx-bishkek",
    slug: "ekskavator-pogruzchik-jcb-3cx-bishkek",
    kind: "equipment",
    categorySlug: "excavators",
    categoryName: "Экскаваторы и тракторы",
    title: "Экскаватор-погрузчик JCB 3CX Super с опытным оператором",
    shortDescription:
      "Копка траншей, планировка участков и погрузка самосвалов по Бишкеку и Чуйской области. Топливо и оператор включены.",
    fullDescription:
      "Сдаётся собственный экскаватор-погрузчик JCB 3CX Super в отличном техническом состоянии. В комплекте узкий траншейный ковш 40 см, планировочный ковш и гидромолот для демонтажа бетона. Выезд по Бишкеку, Новопавловке, Сокулуку и Канту. Оформление через Безопасную сделку с фотофиксацией начала и завершения смены.",
    city: "Bishkek",
    district: "Октябрьский р-н (Южная магистраль)",
    location: { lat: 42.8312, lng: 74.6024 },
    primaryRate: { unit: "hour", price: somToTyiyn(2800) },
    secondaryRates: [{ unit: "shift", price: somToTyiyn(20000) }],
    deposit: null,
    operatorIncluded: true,
    safeDealAvailable: true,
    photoInspectionRequired: true,
    rating: 4.95,
    reviewCount: 48,
    coverImageUrl:
      "https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      digDepthMeters: 5.4,
      bucketVolumeM3: 1.1,
      chassisType: "wheeled",
      hydraulicHammer: true,
    },
    owner: {
      id: "usr-azamat-spec",
      displayName: "Азамат СпецТранс КГ",
      isVerifiedKyc: true,
      completedDealsCount: 134,
      responseMinutes: 7,
    },
    serviceFeeBps: 700,
    bookedSlotsUtc: [
      {
        startAt: "2026-12-10T03:00:00Z",
        endAt: "2026-12-10T11:00:00Z",
      },
    ],
    nextAvailableAtUtc: "2026-12-09T03:00:00Z",
    updatedAtUtc: "2026-12-08T10:00:00Z",
  },
  {
    id: "lst-makita-ga9020-bishkek",
    slug: "bolgarka-ushm-makita-ga9020-230mm-bishkek",
    kind: "equipment",
    categorySlug: "power-tools",
    categoryName: "Электроинструмент и стройоборудование",
    title: "Болгарка (УШМ) Makita GA9020, диск 230 мм, 2200 Вт",
    shortDescription:
      "Профессиональная большая болгарка для резки швеллера, арматуры, бетона и тротуарной плитки. Плавный пуск.",
    fullDescription:
      "Надёжная японская угловая шлифмашина Makita GA9020 с плавным пуском и защитным кожухом. Перед выдачей и при возврате делается быстрая фотофиксация в приложении — залог автоматически размораживается сразу после приёмки инструмента.",
    city: "Bishkek",
    district: "Свердловский р-н (Аламедин-1)",
    location: { lat: 42.8835, lng: 74.6431 },
    primaryRate: { unit: "day", price: somToTyiyn(600) },
    secondaryRates: [],
    deposit: somToTyiyn(4000),
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: true,
    rating: 4.88,
    reviewCount: 63,
    coverImageUrl:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      powerWatts: 2200,
      powerSupply: "220v",
      discDiameterMm: 230,
    },
    owner: {
      id: "usr-prokat-ustokg",
      displayName: "Прокат Инструмента «Усто»",
      isVerifiedKyc: true,
      completedDealsCount: 412,
      responseMinutes: 4,
    },
    serviceFeeBps: 800,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T02:00:00Z",
    updatedAtUtc: "2026-12-08T09:30:00Z",
  },
  {
    id: "lst-welder-ruslan-bishkek",
    slug: "svarshik-argonshik-vyezd-s-generatorom-bishkek",
    kind: "service",
    categorySlug: "welders",
    categoryName: "Сварщики и металлоконструкции",
    title: "Сварщик-аргонщик 6 разряда (TIG / полуавтомат) с выездом",
    shortDescription:
      "Сварка навесов, ворот, нержавейки, труб отопления и алюминия. Есть собственный бензогенератор для участков без света.",
    fullDescription:
      "Выполняю сварочные работы любой сложности по Бишкеку и пригороду: каркасы лестниц, навесы из профильной трубы, герметичная сварка труб отопления и нержавейки аргоном (TIG). На стройплощадки без электричества приезжаю со своим генератором 6.5 кВт. Оплата через Безопасную сделку: деньги резервируются и переводятся только после проверки швов заказчиком.",
    city: "Bishkek",
    district: "Ленинский р-н (Джал)",
    location: { lat: 42.8439, lng: 74.5651 },
    primaryRate: { unit: "hour", price: somToTyiyn(1200) },
    secondaryRates: [{ unit: "shift", price: somToTyiyn(8000) }],
    deposit: null,
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: false,
    rating: 4.98,
    reviewCount: 91,
    coverImageUrl:
      "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      weldingType: "tig",
      experienceYears: 11,
      hasOwnGenerator: true,
    },
    owner: {
      id: "usr-master-ruslan",
      displayName: "Руслан Мамытов (Мастер)",
      isVerifiedKyc: true,
      completedDealsCount: 215,
      responseMinutes: 5,
    },
    serviceFeeBps: 700,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T04:00:00Z",
    updatedAtUtc: "2026-12-08T11:15:00Z",
  },
  {
    id: "lst-welder-inverter-resanta-bishkek",
    slug: "arenda-svarochnogo-apparata-resanta-250-bishkek",
    kind: "equipment",
    categorySlug: "power-tools",
    categoryName: "Электроинструмент и стройоборудование",
    title: "Сварочный инвертор Ресанта САИ-250 + маска хамелеон",
    shortDescription:
      "Лёгкий и мощный сварочный аппарат для самостоятельной сварки забора или ворот. Работает даже при просадке сети до 160В.",
    fullDescription:
      "Аренда сварочного аппарата Ресанта САИ-250А вместе с автоматической маской «хамелеон» и длинными медными кабелями (5 метров). Отлично варит электродами 3 и 4 мм даже на дачных и строительных линиях со слабым напряжением.",
    city: "Bishkek",
    district: "Первомайский р-н (Баялинова)",
    location: { lat: 42.8941, lng: 74.5912 },
    primaryRate: { unit: "day", price: somToTyiyn(700) },
    secondaryRates: [],
    deposit: somToTyiyn(5000),
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: true,
    rating: 4.82,
    reviewCount: 29,
    coverImageUrl:
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      powerWatts: 4500,
      powerSupply: "220v",
    },
    owner: {
      id: "usr-prokat-ustokg",
      displayName: "Прокат Инструмента «Усто»",
      isVerifiedKyc: true,
      completedDealsCount: 412,
      responseMinutes: 4,
    },
    serviceFeeBps: 800,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T02:00:00Z",
    updatedAtUtc: "2026-12-08T08:45:00Z",
  },
  {
    id: "lst-mini-excavator-kubota-osh",
    slug: "mini-ekskavator-kubota-kx037-osh",
    kind: "equipment",
    categorySlug: "excavators",
    categoryName: "Экскаваторы и тракторы",
    title: "Гусеничный мини-экскаватор Kubota 3.7 т для узких дворов",
    shortDescription:
      "Проходит в ворота шириной 1.6 м, резиновые гусеницы не портят брусчатку. С оператором по г. Ош.",
    fullDescription:
      "Компактный японский мини-экскаватор на резиновом ходу для прокладки водопровода, септиков и дренажа в стеснённых дворах без повреждения тротуарной плитки. Доставка эвакуатором по городу Ош и Кара-Суйскому району.",
    city: "Osh",
    district: "мкр. Черемушки",
    location: { lat: 40.5261, lng: 72.7985 },
    primaryRate: { unit: "hour", price: somToTyiyn(2200) },
    secondaryRates: [{ unit: "shift", price: somToTyiyn(16000) }],
    deposit: null,
    operatorIncluded: true,
    safeDealAvailable: true,
    photoInspectionRequired: true,
    rating: 4.91,
    reviewCount: 27,
    coverImageUrl:
      "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      digDepthMeters: 3.4,
      bucketVolumeM3: 0.14,
      chassisType: "tracked",
      hydraulicHammer: false,
    },
    owner: {
      id: "usr-bakyt-osh",
      displayName: "Бакыт ЮгСтройТехника",
      isVerifiedKyc: true,
      completedDealsCount: 79,
      responseMinutes: 10,
    },
    serviceFeeBps: 700,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T03:00:00Z",
    updatedAtUtc: "2026-12-08T07:20:00Z",
  },
  {
    id: "lst-lawnmower-honda-bishkek",
    slug: "benzinovaya-gazonokosilka-samokhodnaya-honda-bishkek",
    kind: "equipment",
    categorySlug: "power-tools",
    categoryName: "Электроинструмент и стройоборудование",
    title: "Самоходная бензиновая газонокосилка Honda HRG 466",
    shortDescription:
      "Ровный покос газонов и участков с травосборником 55 л. Заправлена и готова к работе, без проводов.",
    fullDescription:
      "Лёгкая в управлении самоходная газонокосилка Honda с острым ножом и большим травосборником. Идеально подходит для частных домов, гостевых дворов и баз отдыха. Складывается в багажник любого универсала или хэтчбека.",
    city: "Bishkek",
    district: "Октябрьский р-н (Орто-Сай)",
    location: { lat: 42.8195, lng: 74.5844 },
    primaryRate: { unit: "day", price: somToTyiyn(1100) },
    secondaryRates: [],
    deposit: somToTyiyn(5000),
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: true,
    rating: 4.9,
    reviewCount: 19,
    coverImageUrl:
      "https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      powerWatts: 2900,
      powerSupply: "petrol",
      discDiameterMm: 460,
    },
    owner: {
      id: "usr-garden-kg",
      displayName: "СадПрокат Бишкек",
      isVerifiedKyc: true,
      completedDealsCount: 64,
      responseMinutes: 8,
    },
    serviceFeeBps: 800,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T03:00:00Z",
    updatedAtUtc: "2026-12-08T12:00:00Z",
  },
  {
    id: "lst-welder-nurlan-osh",
    slug: "brigada-svarshikov-navesy-vorota-osh",
    kind: "service",
    categorySlug: "welders",
    categoryName: "Сварщики и металлоконструкции",
    title: "Мастер-сварщик: ворота, фермы, навесы под ключ (полуавтомат)",
    shortDescription:
      "Чистый шов полуавтоматом без шлака, точная геометрия по лазерному уровню. Выезд на замер по г. Ош.",
    fullDescription:
      "Изготавливаю и монтирую металлические навесы, откатные ворота, козырьки и складские стеллажи. Работаем полуавтоматом и дуговой сваркой, соблюдаем сроки по договору через Безопасную сделку.",
    city: "Osh",
    district: "Центр",
    location: { lat: 40.5152, lng: 72.8082 },
    primaryRate: { unit: "shift", price: somToTyiyn(6500) },
    secondaryRates: [{ unit: "hour", price: somToTyiyn(950) }],
    deposit: null,
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: false,
    rating: 4.93,
    reviewCount: 38,
    coverImageUrl:
      "https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      weldingType: "mig",
      experienceYears: 8,
      hasOwnGenerator: false,
    },
    owner: {
      id: "usr-master-nurlan",
      displayName: "Нурлан Кадыров (Мастер)",
      isVerifiedKyc: true,
      completedDealsCount: 92,
      responseMinutes: 12,
    },
    serviceFeeBps: 700,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T04:00:00Z",
    updatedAtUtc: "2026-12-08T09:10:00Z",
  },
  {
    id: "lst-electrician-timur-bishkek",
    slug: "elektrik-sborka-shitov-380v-bishkek",
    kind: "service",
    categorySlug: "electricians",
    categoryName: "Электрики и монтаж щитов",
    title: "Инженер-электрик: сборка электрощитов 220/380В и ввод на стройку",
    shortDescription:
      "Подключение стройплощадок, сборка щитов с защитой от скачков напряжения, поиск обрыва кабеля.",
    fullDescription:
      "Профессиональный электромонтаж для частных домов, коммерческих помещений и строительных объектов. Подключение трёхфазных станков и временных стройщитов 380В с УЗО и реле контроля напряжения.",
    city: "Bishkek",
    district: "Октябрьский р-н (Кок-Жар)",
    location: { lat: 42.8388, lng: 74.6345 },
    primaryRate: { unit: "visit", price: somToTyiyn(1500) },
    secondaryRates: [{ unit: "shift", price: somToTyiyn(7500) }],
    deposit: null,
    operatorIncluded: false,
    safeDealAvailable: true,
    photoInspectionRequired: false,
    rating: 4.97,
    reviewCount: 54,
    coverImageUrl:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
    galleryUrls: [
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1200&q=80",
    ],
    attributes: {
      voltageAccess: "over_1000v",
      experienceYears: 14,
    },
    owner: {
      id: "usr-master-timur",
      displayName: "Тимур Садыков (Инженер)",
      isVerifiedKyc: true,
      completedDealsCount: 148,
      responseMinutes: 6,
    },
    serviceFeeBps: 700,
    bookedSlotsUtc: [],
    nextAvailableAtUtc: "2026-12-09T05:00:00Z",
    updatedAtUtc: "2026-12-08T10:40:00Z",
  },
];

const idempotencyStore = new Map<string, BookingResponse>();

export function queryDemoCategories(kind: ListingKindFilter = "all"): CategoryListResponse {
  const items =
    kind === "all"
      ? [...DEMO_CATEGORIES]
      : DEMO_CATEGORIES.filter((cat) => cat.kind === kind);
  return { items };
}

export function queryDemoListings(rawQuery: Partial<CatalogSearchQuery>): ListingPageResponse {
  const query = CatalogSearchQuerySchema.parse(rawQuery);
  const attrFilters = parseSerializedAttributeFilters(query.attrs);

  const filtered = DEMO_LISTINGS.filter((item) => {
    if (query.kind !== "all" && item.kind !== query.kind) {
      return false;
    }
    if (query.categorySlug && item.categorySlug !== query.categorySlug) {
      return false;
    }
    if (query.city && item.city !== query.city) {
      return false;
    }
    if (query.onlySafeDeal && !item.safeDealAvailable) {
      return false;
    }
    if (query.noDeposit && item.deposit !== null) {
      return false;
    }
    if (query.withOperator && !item.operatorIncluded) {
      return false;
    }
    if (query.q && query.q.length > 0) {
      const needle = query.q.toLowerCase();
      const haystack = `${item.title} ${item.shortDescription} ${item.categoryName} ${item.district}`.toLowerCase();
      if (!haystack.includes(needle)) {
        return false;
      }
    }

    const activeCategory = DEMO_CATEGORIES.find((c) => c.slug === item.categorySlug);
    for (const [filterKey, filterVal] of Object.entries(attrFilters)) {
      const itemVal = item.attributes[filterKey];
      if (itemVal === undefined) {
        return false;
      }
      const schemaField = activeCategory?.attributeSchema.find((f) => f.key === filterKey);
      if (schemaField?.type === "number" && typeof filterVal === "number" && typeof itemVal === "number") {
        // Числовые фильтры в каталоге работают как минимальный порог ("не менее X")
        if (itemVal < filterVal) {
          return false;
        }
      } else if (String(itemVal) !== String(filterVal)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (query.sort === "price_asc") {
      return a.primaryRate.price.amount - b.primaryRate.price.amount;
    }
    if (query.sort === "price_desc") {
      return b.primaryRate.price.amount - a.primaryRate.price.amount;
    }
    if (query.sort === "rating_desc") {
      return b.rating - a.rating;
    }
    return b.reviewCount - a.reviewCount;
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / query.pageSize));
  const startIndex = (query.page - 1) * query.pageSize;
  const pageSlice = sorted.slice(startIndex, startIndex + query.pageSize).map((detail) => {
    const {
      fullDescription: _fullDescription,
      galleryUrls: _galleryUrls,
      serviceFeeBps: _serviceFeeBps,
      bookedSlotsUtc: _bookedSlotsUtc,
      ...card
    } = detail;
    return card;
  });

  return {
    items: pageSlice,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages,
    },
  };
}

export function getDemoListingDetailBySlug(slug: string): ListingDetailResponse {
  const item = DEMO_LISTINGS.find((entry) => entry.slug === slug);
  if (!item) {
    throw new ProblemDetailsError({
      type: "https://api.ustorent.kg/problems/listing-not-found",
      title: "Объявление не найдено",
      status: 404,
      detail: `Карточка «${slug}» снята с публикации или не существует.`,
      instance: `/api/v1/listings/${slug}`,
    });
  }
  const category = DEMO_CATEGORIES.find((cat) => cat.slug === item.categorySlug);
  if (!category) {
    throw new ProblemDetailsError({
      type: "https://api.ustorent.kg/problems/category-not-found",
      title: "Категория не найдена",
      status: 404,
      detail: `Категория «${item.categorySlug}» не найдена.`,
      instance: `/api/v1/listings/${slug}`,
    });
  }

  return { item, category };
}

export function createDemoBooking(
  payload: CreateBookingRequest,
  idempotencyKey: string
): BookingResponse {
  const cached = idempotencyStore.get(idempotencyKey);
  if (cached) {
    return cached;
  }

  const listing = DEMO_LISTINGS.find((entry) => entry.id === payload.listingId);
  if (!listing) {
    throw new ProblemDetailsError({
      type: "https://api.ustorent.kg/problems/listing-not-found",
      title: "Объявление не найдено",
      status: 404,
      detail: "Выбранная техника или мастер не найдены.",
      instance: "/api/v1/bookings",
    });
  }

  const candidateSlot = {
    startAt: payload.startAtUtc,
    endAt: payload.endAtUtc,
  };

  if (hasUtcSlotOverlap(candidateSlot, listing.bookedSlotsUtc)) {
    throw new ProblemDetailsError({
      type: "https://api.ustorent.kg/problems/booking-overlap",
      title: "Выбранные даты уже заняты",
      status: 409,
      detail: `На выбранное время (${payload.startAtUtc} — ${payload.endAtUtc}) техника уже забронирована другим клиентом. Пожалуйста, выберите свободный слот.`,
      instance: "/api/v1/bookings",
    });
  }

  const allRates = [listing.primaryRate, ...listing.secondaryRates];
  const matchedRate =
    allRates.find((r) => r.unit === payload.pricingUnit) ?? listing.primaryRate;

  const breakdown = calculateSafeDealBreakdown({
    unitPrice: matchedRate.price,
    unitsCount: payload.unitsCount,
    deposit: listing.deposit,
    serviceFeeBps: listing.serviceFeeBps,
  });

  listing.bookedSlotsUtc.push(candidateSlot);

  const booking: BookingResponse = {
    bookingId: `bkg-${Date.now()}`,
    listingId: listing.id,
    escrowStatus: "Frozen",
    startAtUtc: payload.startAtUtc,
    endAtUtc: payload.endAtUtc,
    rentalSubtotal: breakdown.rentalSubtotal,
    depositAmount: breakdown.depositAmount,
    platformCommission: breakdown.platformCommission,
    totalFrozenInEscrow: breakdown.totalFrozenInEscrow,
    createdAtUtc: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
  };

  idempotencyStore.set(idempotencyKey, booking);
  return booking;
}

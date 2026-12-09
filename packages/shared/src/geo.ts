import { z } from "zod";
import type { components } from "@ustorent/api-contract";

export type GeoPoint = components["schemas"]["GeoPoint"];
export type KyrgyzCityCode = components["schemas"]["KyrgyzCityCode"];

/**
 * Координаты по стандарту WGS84
 */
export const GeoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/**
 * Поддержка формата GeoJSON Point ([longitude, latitude]) для интеграции с картами и PostGIS
 */
export const GeoJsonPointSchema = z.object({
  type: z.literal("Point"),
  coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
});

export type GeoJsonPoint = z.infer<typeof GeoJsonPointSchema>;

export function toGeoJsonPoint(point: GeoPoint): GeoJsonPoint {
  return {
    type: "Point",
    coordinates: [point.lng, point.lat],
  };
}

export const KyrgyzCityCodeSchema = z.enum([
  "Bishkek",
  "Osh",
  "Jalal-Abad",
  "Karakol",
  "Tokmok",
]);

export const KYRGYZ_CITIES: readonly {
  code: KyrgyzCityCode;
  label: string;
  center: GeoPoint;
}[] = [
  { code: "Bishkek", label: "Бишкек", center: { lat: 42.8746, lng: 74.5698 } },
  { code: "Osh", label: "Ош", center: { lat: 40.514, lng: 72.8161 } },
  { code: "Jalal-Abad", label: "Джалал-Абад", center: { lat: 40.9333, lng: 73.0 } },
  { code: "Karakol", label: "Каракол", center: { lat: 42.4907, lng: 78.3936 } },
  { code: "Tokmok", label: "Токмок", center: { lat: 42.8419, lng: 75.3015 } },
] as const;

const CITY_LABELS_MAP: Record<KyrgyzCityCode, string> = {
  Bishkek: "Бишкек",
  Osh: "Ош",
  "Jalal-Abad": "Джалал-Абад",
  Karakol: "Каракол",
  Tokmok: "Токмок",
};

export function getCityLabel(code: KyrgyzCityCode): string {
  return CITY_LABELS_MAP[code];
}

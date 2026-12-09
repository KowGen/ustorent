import { z } from "zod";
import type { components } from "@ustorent/api-contract";

export type Category = components["schemas"]["Category"];
export type CategoryAttributeField = components["schemas"]["CategoryAttributeField"];
export type PolymorphicAttributeValue = string | number | boolean;
export type PolymorphicAttributesMap = Record<string, PolymorphicAttributeValue>;

export interface FormattedAttributeBadge {
  key: string;
  label: string;
  formattedValue: string;
}

/**
 * Динамически строит строгую Zod-схему для валидации атрибутов конкретной категории
 * (например, экскаватор vs болгарка vs сварщик).
 */
export function buildCategoryAttributesValidator(
  fields: readonly CategoryAttributeField[]
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    if (field.type === "number") {
      let numSchema = z.number();
      if (typeof field.min === "number") {
        numSchema = numSchema.min(field.min);
      }
      if (typeof field.max === "number") {
        numSchema = numSchema.max(field.max);
      }
      shape[field.key] = numSchema.optional();
    } else if (field.type === "boolean") {
      shape[field.key] = z.boolean().optional();
    } else if (field.type === "enum" && field.options && field.options.length > 0) {
      const allowedValues = field.options.map((opt) => opt.value);
      const first = allowedValues[0];
      if (first !== undefined) {
        shape[field.key] = z.enum([first, ...allowedValues.slice(1)]).optional();
      }
    } else {
      shape[field.key] = z.string().max(120).optional();
    }
  }

  return z.object(shape);
}

/**
 * Превращает сырые атрибуты карточки в понятные человеку плашки характеристик
 * на основе JSON-схемы категории.
 */
export function formatCardHighlightAttributes(
  schema: readonly CategoryAttributeField[],
  attributes: Readonly<Record<string, string | number | boolean>>
): FormattedAttributeBadge[] {
  const result: FormattedAttributeBadge[] = [];

  for (const field of schema) {
    if (!field.showOnCard) {
      continue;
    }
    const rawVal = attributes[field.key];
    if (rawVal === undefined) {
      continue;
    }

    const formattedValue = formatSingleAttributeValue(field, rawVal);
    result.push({
      key: field.key,
      label: field.label,
      formattedValue,
    });
  }

  return result;
}

export function formatSingleAttributeValue(
  field: CategoryAttributeField,
  rawVal: PolymorphicAttributeValue
): string {
  if (field.type === "boolean") {
    return rawVal === true ? "Да" : "Нет";
  }

  if (field.type === "enum" && field.options) {
    const matched = field.options.find((opt) => opt.value === String(rawVal));
    if (matched) {
      return matched.label;
    }
  }

  if (field.type === "number" && field.unit) {
    return `${rawVal} ${field.unit}`;
  }

  return field.unit ? `${rawVal} ${field.unit}` : String(rawVal);
}

const AttributeFiltersRecordSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean()])
);

export function parseSerializedAttributeFilters(raw: string | undefined): PolymorphicAttributesMap {
  if (!raw || raw.trim().length === 0) {
    return {};
  }
  try {
    const decoded: unknown = JSON.parse(raw);
    const parsed = AttributeFiltersRecordSchema.safeParse(decoded);
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function serializeAttributeFilters(filters: PolymorphicAttributesMap): string | undefined {
  const cleaned: PolymorphicAttributesMap = {};
  for (const [key, val] of Object.entries(filters)) {
    if (val !== "" && val !== false) {
      cleaned[key] = val;
    }
  }
  return Object.keys(cleaned).length > 0 ? JSON.stringify(cleaned) : undefined;
}

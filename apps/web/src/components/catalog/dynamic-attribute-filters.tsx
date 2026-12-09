"use client";

import type { Category, PolymorphicAttributesMap } from "@ustorent/shared";

export interface DynamicAttributeFiltersProps {
  category: Category;
  values: PolymorphicAttributesMap;
  onChange: (key: string, value: string | number | boolean | undefined) => void;
}

/**
 * Автоматически строит UI-фильтры по JSON-схеме выбранной категории:
 * - Экскаваторы: глубина копания (м), ходовая база (колёсный/гусеничный), гидромолот
 * - Инструмент: мощность (Вт), тип питания (220В/аккумулятор/бензин)
 * - Сварщики: вид сварки (TIG/MIG/MMA), стаж (лет), свой генератор
 */
export function DynamicAttributeFilters({
  category,
  values,
  onChange,
}: DynamicAttributeFiltersProps) {
  const filterableFields = category.attributeSchema.filter((field) => field.filterable);

  if (filterableFields.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={`Фильтры характеристик: ${category.name}`}
      className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
          Параметры рубрики «{category.name}»
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filterableFields.map((field) => {
          const currentVal = values[field.key];

          if (field.type === "enum" && field.options) {
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <label
                  htmlFor={`attr-${field.key}`}
                  className="text-xs font-medium text-slate-700"
                >
                  {field.label}
                </label>
                <select
                  id={`attr-${field.key}`}
                  value={typeof currentVal === "string" ? currentVal : ""}
                  onChange={(e) => onChange(field.key, e.target.value || undefined)}
                  className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                >
                  <option value="">Любой вариант</option>
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.type === "number") {
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <label
                  htmlFor={`attr-${field.key}`}
                  className="text-xs font-medium text-slate-700"
                >
                  {field.label} {field.unit ? `(от, ${field.unit})` : "(не менее)"}
                </label>
                <input
                  id={`attr-${field.key}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  placeholder={field.min !== undefined ? `от ${field.min}` : "0"}
                  value={typeof currentVal === "number" ? currentVal : ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      onChange(field.key, undefined);
                      return;
                    }
                    const parsed = Number(raw);
                    if (!Number.isNaN(parsed)) {
                      onChange(field.key, parsed);
                    }
                  }}
                  className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                />
              </div>
            );
          }

          if (field.type === "boolean") {
            return (
              <label
                key={field.key}
                className="flex items-center gap-2.5 self-end rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 cursor-pointer hover:border-amber-300"
              >
                <input
                  type="checkbox"
                  checked={currentVal === true}
                  onChange={(e) => onChange(field.key, e.target.checked ? true : undefined)}
                  className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                />
                <span>{field.label}</span>
              </label>
            );
          }

          return null;
        })}
      </div>
    </section>
  );
}

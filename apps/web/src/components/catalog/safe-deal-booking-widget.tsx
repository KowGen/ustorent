"use client";

import { useMemo, useState } from "react";
import { AlertCircle, CalendarClock, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import {
  calculateSafeDealBreakdown,
  formatMoney,
  formatUtcForDisplay,
  PRICING_UNIT_LABELS,
  toUserFriendlyErrorMessage,
  useCreateBookingMutation,
  type ListingDetail,
  type PricingUnit,
} from "@ustorent/shared";
import { browserBookingRepository } from "@/lib/api-adapters";
import { Button } from "@/components/ui/button";

export interface SafeDealBookingWidgetProps {
  listing: ListingDetail;
}

const PRESET_UTC_SLOTS: readonly {
  id: string;
  label: string;
  startAtUtc: string;
  endAtUtc: string;
  hint?: string;
}[] = [
  {
    id: "slot-dec-09",
    label: "9 дек, 09:00–17:00 (Бишкек)",
    startAtUtc: "2026-12-09T03:00:00Z",
    endAtUtc: "2026-12-09T11:00:00Z",
  },
  {
    id: "slot-dec-10",
    label: "10 дек, 09:00–17:00 (Проверка 409 Conflict)",
    startAtUtc: "2026-12-10T03:00:00Z",
    endAtUtc: "2026-12-10T11:00:00Z",
    hint: "На экскаваторе JCB этот слот уже занят — демонстрация защиты 409 Conflict",
  },
  {
    id: "slot-dec-11",
    label: "11 дек, 09:00–17:00 (Бишкек)",
    startAtUtc: "2026-12-11T03:00:00Z",
    endAtUtc: "2026-12-11T11:00:00Z",
  },
] as const;

export function SafeDealBookingWidget({ listing }: SafeDealBookingWidgetProps) {
  const availableRates = useMemo(
    () => [listing.primaryRate, ...listing.secondaryRates],
    [listing.primaryRate, listing.secondaryRates]
  );

  const [selectedUnit, setSelectedUnit] = useState<PricingUnit>(listing.primaryRate.unit);
  const [unitsCount, setUnitsCount] = useState<number>(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(PRESET_UTC_SLOTS[0]?.id ?? "slot-dec-09");

  const activeRate =
    availableRates.find((r) => r.unit === selectedUnit) ?? listing.primaryRate;

  const breakdown = useMemo(
    () =>
      calculateSafeDealBreakdown({
        unitPrice: activeRate.price,
        unitsCount,
        deposit: listing.deposit,
        serviceFeeBps: listing.serviceFeeBps,
      }),
    [activeRate.price, listing.deposit, listing.serviceFeeBps, unitsCount]
  );

  const selectedSlot =
    PRESET_UTC_SLOTS.find((s) => s.id === selectedSlotId) ?? PRESET_UTC_SLOTS[0]!;

  const bookingMutation = useCreateBookingMutation({
    bookingRepo: browserBookingRepository,
    listingSlug: listing.slug,
  });

  const handleBookClick = () => {
    bookingMutation.mutate({
      listingId: listing.id,
      pricingUnit: activeRate.unit,
      unitsCount,
      startAtUtc: selectedSlot.startAtUtc,
      endAtUtc: selectedSlot.endAtUtc,
    });
  };

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Тариф
          </span>
          <div className="text-2xl font-extrabold text-slate-900">
            {formatMoney(activeRate.price)}
            <span className="text-sm font-normal text-slate-500">
              {" "}
              / {PRICING_UNIT_LABELS[activeRate.unit]}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Эскроу КР
        </span>
      </div>

      {/* Переключатель тарифа, если у техники/мастера несколько ставок (час / смена) */}
      {availableRates.length > 1 && (
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Формат расчёта
          </label>
          <div className="grid grid-cols-2 gap-2">
            {availableRates.map((rate) => (
              <button
                key={rate.unit}
                type="button"
                onClick={() => setSelectedUnit(rate.unit)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  rate.unit === activeRate.unit
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                }`}
              >
                {formatMoney(rate.price)} / {PRICING_UNIT_LABELS[rate.unit]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Количество часов / смен / суток */}
      <div className="mb-4">
        <label
          htmlFor="units-count-input"
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Количество ({PRICING_UNIT_LABELS[activeRate.unit]})
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUnitsCount((c) => Math.max(1, c - 1))}
            className="h-10 w-10 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-800 hover:bg-slate-100"
            aria-label="Уменьшить количество"
          >
            −
          </button>
          <input
            id="units-count-input"
            type="number"
            min={1}
            max={90}
            value={unitsCount}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isInteger(val) && val >= 1 && val <= 90) {
                setUnitsCount(val);
              }
            }}
            className="h-10 flex-1 rounded-xl border border-slate-300 text-center text-sm font-bold text-slate-900"
          />
          <button
            type="button"
            onClick={() => setUnitsCount((c) => Math.min(90, c + 1))}
            className="h-10 w-10 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-800 hover:bg-slate-100"
            aria-label="Увеличить количество"
          >
            +
          </button>
        </div>
      </div>

      {/* Выбор слота времени (хранится и отправляется строго в ISO 8601 UTC) */}
      <div className="mb-5">
        <label
          htmlFor="utc-slot-select"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
        >
          <CalendarClock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          Дата и время выхода (время Бишкека, UTC+6)
        </label>
        <select
          id="utc-slot-select"
          value={selectedSlotId}
          onChange={(e) => setSelectedSlotId(e.target.value)}
          className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
        >
          {PRESET_UTC_SLOTS.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {slot.label}
            </option>
          ))}
        </select>
        {selectedSlot.hint && listing.bookedSlotsUtc.length > 0 && (
          <p className="mt-1 text-xs text-amber-700">{selectedSlot.hint}</p>
        )}
      </div>

      {/* Точный целочисленный расчёт в тыйынах -> сомах (без float!) */}
      <dl className="mb-5 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
        <div className="flex justify-between text-slate-700">
          <dt>Стоимость работы / аренды:</dt>
          <dd className="font-semibold text-slate-900">{formatMoney(breakdown.rentalSubtotal)}</dd>
        </div>

        <div className="flex justify-between text-slate-700">
          <dt>Возвратный залог:</dt>
          <dd className="font-semibold text-slate-900">
            {breakdown.depositAmount.amount === 0
              ? "Без залога (0 сом)"
              : formatMoney(breakdown.depositAmount)}
          </dd>
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <dt>
            Комиссия Безопасной сделки ({(listing.serviceFeeBps / 100).toFixed(0)}%, удерживается с
            исполнителя):
          </dt>
          <dd>{formatMoney(breakdown.platformCommission)}</dd>
        </div>

        <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
          <dt>К резерву на эскроу:</dt>
          <dd className="text-amber-700">{formatMoney(breakdown.totalFrozenInEscrow)}</dd>
        </div>
      </dl>

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={bookingMutation.isPending}
        onClick={handleBookClick}
      >
        <Lock className="h-4 w-4" aria-hidden="true" />
        {bookingMutation.isPending
          ? "Резервируем слот..."
          : listing.kind === "equipment"
            ? "Забронировать через Безопасную сделку"
            : "Заказать мастера с защитой оплаты"}
      </Button>

      <p className="mt-2.5 text-center text-xs text-slate-500">
        Деньги замораживаются на счёте платформы и переводятся исполнителю только после приёмки.
      </p>

      {/* Ошибка 409 Conflict / сеть (RFC 9457) */}
      {bookingMutation.isError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <div className="font-bold">Бронирование не оформлено</div>
            <p className="mt-0.5">{toUserFriendlyErrorMessage(bookingMutation.error)}</p>
          </div>
        </div>
      )}

      {/* Успешное создание бронирования (201 Created) */}
      {bookingMutation.isSuccess && bookingMutation.data && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950"
        >
          <div className="flex items-center gap-1.5 font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Сделка #{bookingMutation.data.bookingId} зарезервирована!
          </div>
          <p className="mt-1 text-emerald-800">
            Статус эскроу: <strong>{bookingMutation.data.escrowStatus}</strong>. Заморожено:{" "}
            <strong>{formatMoney(bookingMutation.data.totalFrozenInEscrow)}</strong>. Период:{" "}
            {formatUtcForDisplay(bookingMutation.data.startAtUtc)} —{" "}
            {formatUtcForDisplay(bookingMutation.data.endAtUtc)}.
          </p>
        </div>
      )}
    </aside>
  );
}

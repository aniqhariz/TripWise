"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Bus,
  Car,
  Check,
  ChevronDown,
  Navigation,
  Plane,
  SlidersHorizontal,
  TrainFront,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { computeTransportCost } from "@/lib/trip-generator";
import type { TransportItem, TransportType } from "@/types/trip";

interface TransportDropdownProps {
  id?: string;
  label?: string;
  value?: string;
  memberCount: number;
  options: TransportItem[];
  onChange: (transportId: string | undefined) => void;
}

function TransportModeIcon({ type }: { type?: TransportType }) {
  switch (type) {
    case "pesawat":
      return <Plane className="h-4 w-4" aria-hidden="true" />;
    case "kereta":
      return <TrainFront className="h-4 w-4" aria-hidden="true" />;
    case "bus":
      return <Bus className="h-4 w-4" aria-hidden="true" />;
    case "travel":
      return <Navigation className="h-4 w-4" aria-hidden="true" />;
    case "mobil":
      return <Car className="h-4 w-4" aria-hidden="true" />;
    default:
      return <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />;
  }
}

export function TransportDropdown({
  id,
  label,
  value,
  memberCount,
  options,
  onChange,
}: TransportDropdownProps) {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const listId = `${triggerId}-listbox`;

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => (value ? options.find((item) => item.id === value) : undefined),
    [options, value],
  );

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const selectedCalc = selected
    ? computeTransportCost(selected, memberCount)
    : null;

  return (
    <div ref={wrapRef} className="relative">
      {label ? (
        <label
          htmlFor={triggerId}
          className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink"
        >
          <Car className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
          {label}
        </label>
      ) : null}

      <button
        id={triggerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl border bg-white px-3 py-2 text-left transition-colors ${
          open
            ? "border-brand-dark ring-1 ring-brand-dark/15"
            : "border-border-soft hover:border-brand-mid"
        }`}
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-brand-dark">
          <TransportModeIcon type={selected?.type} />
        </span>

        <span className="min-w-0 flex-1">
          {selected && selectedCalc ? (
            <>
              <span className="block truncate text-sm font-bold text-ink">
                {selected.name}
              </span>
              <span className="block truncate text-[11px] text-ink-muted">
                Dari {selected.originCity} · {formatRupiah(selectedCalc.total)} (
                {selectedCalc.units}{" "}
                {selected.pricingUnit === "per_person" ? "tiket" : "armada"})
                {selected.id.startsWith("est-private-")
                  ? ` · ${selected.notes}`
                  : ""}
              </span>
            </>
          ) : (
            <>
              <span className="block truncate text-sm font-medium text-ink">
                Otomatis oleh sistem
              </span>
              <span className="block truncate text-[11px] text-ink-muted">
                {options.length} opsi transportasi tersedia
              </span>
            </>
          )}
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="tw-scroll-thin absolute left-0 right-0 top-[calc(100%+6px)] z-[620] max-h-80 space-y-1 overflow-y-auto rounded-2xl border border-border-soft bg-white p-1.5 shadow-xl"
        >
          <li role="option" aria-selected={!value}>
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                !value
                  ? "bg-subtle text-brand-dark"
                  : "text-ink hover:bg-canvas"
              }`}
            >
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  !value
                    ? "bg-brand-dark text-white"
                    : "bg-subtle/80 text-brand-dark"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Otomatis oleh sistem</span>
                <span className="block text-[11px] text-ink-muted">
                  Pilih rute paling sesuai untuk setiap paket
                </span>
              </span>
              {!value ? (
                <Check
                  className="h-4 w-4 shrink-0 text-brand-dark"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          </li>

          {options.map((item) => {
            const isSelected = item.id === value;
            const calc = computeTransportCost(item, memberCount);
            const unitLabel =
              item.pricingUnit === "per_person"
                ? "/ org"
                : `/ armada (maks ${item.capacityPerArmada})`;

            return (
              <li key={item.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? "bg-subtle text-brand-dark"
                      : "text-ink hover:bg-canvas"
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isSelected
                        ? "bg-brand-dark text-white"
                        : "bg-subtle/80 text-brand-dark"
                    }`}
                  >
                    <TransportModeIcon type={item.type} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                      Dari {item.originCity} ({item.originCode} →{" "}
                      {item.destinationCode}) · {formatRupiah(item.estimatedPrice)}{" "}
                      {unitLabel}
                    </span>
                    {item.id.startsWith("est-private-") ? (
                      <span className="mt-0.5 block truncate text-[10.5px] font-semibold text-brand-text">
                        {item.notes}
                      </span>
                    ) : null}
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                    <span className="text-xs font-bold text-brand-dark">
                      {formatRupiah(calc.total)}
                    </span>
                    <span className="text-[10px] text-ink-muted">
                      {calc.units}{" "}
                      {item.pricingUnit === "per_person" ? "tiket" : "armada"}
                    </span>
                  </span>

                  {isSelected ? (
                    <Check
                      className="h-4 w-4 shrink-0 text-brand-dark"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

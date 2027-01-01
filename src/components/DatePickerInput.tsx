"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const DAY_HEADERS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function parseIso(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return new Date(2026, 11, 18);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadable(iso: string): string {
  const d = parseIso(iso);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

interface DatePickerInputProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
  className?: string;
}

export function DatePickerInput({
  id,
  label,
  value,
  onChange,
  className = "",
}: DatePickerInputProps) {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const dialogId = `${triggerId}-calendar`;

  const selectedDate = useMemo(() => parseIso(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedDate.getMonth());

  const wrapRef = useRef<HTMLDivElement>(null);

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

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<{ date: Date | null; iso: string }> = [];

    for (let i = 0; i < startOffset; i++) {
      list.push({ date: null, iso: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      list.push({ date: dt, iso: toIso(dt) });
    }
    return list;
  }, [viewYear, viewMonth]);

  const todayIso = toIso(new Date());

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label ? (
        <label
          htmlFor={triggerId}
          className="mb-1.5 block text-xs font-bold text-ink"
        >
          {label}
        </label>
      ) : null}

      <button
        id={triggerId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => {
          if (!open) {
            setViewYear(selectedDate.getFullYear());
            setViewMonth(selectedDate.getMonth());
          }
          setOpen((v) => !v);
        }}
        className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 text-left text-sm font-medium text-ink transition-colors ${
          open
            ? "border-brand-dark ring-1 ring-brand-dark/15"
            : "border-border-soft hover:border-brand-mid"
        }`}
      >
        <span className="truncate">{formatReadable(value)}</span>
        <Calendar
          className="h-4 w-4 shrink-0 text-brand-dark"
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Pilih tanggal keberangkatan"
          className="absolute left-0 top-[calc(100%+6px)] z-[640] w-[288px] rounded-2xl border border-border-soft bg-white p-3.5 shadow-xl sm:w-[300px]"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft bg-canvas text-brand-dark transition-colors hover:bg-subtle"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="font-display text-sm font-bold text-ink">
              {MONTH_NAMES_ID[viewMonth]} {viewYear}
            </p>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Bulan berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft bg-canvas text-brand-dark transition-colors hover:bg-subtle"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold text-ink-muted">
            {DAY_HEADERS_ID.map((dh) => (
              <span key={dh} className="py-1">
                {dh}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1 text-center">
            {cells.map((cell) => {
              if (!cell.date) {
                return <span key={cell.iso} className="h-9" />;
              }
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  aria-pressed={isSelected}
                  className={`inline-flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    isSelected
                      ? "bg-brand-dark font-bold text-white"
                      : isToday
                        ? "border border-brand-strong bg-subtle font-bold text-brand-dark"
                        : "text-ink hover:bg-subtle/75"
                  }`}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border-soft pt-2.5 text-xs">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                onChange(toIso(now));
                setOpen(false);
              }}
              className="rounded-lg px-2.5 py-1.5 font-bold text-brand-text hover:bg-subtle"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2.5 py-1.5 font-semibold text-ink-muted hover:bg-canvas hover:text-ink"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

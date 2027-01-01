"use client";

import React, { useId } from "react";

interface RupiahInputProps {
  id?: string;
  name?: string;
  label?: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  required?: boolean;
  describedBy?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

function formatDigits(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return "";
  return Math.round(val).toLocaleString("id-ID");
}

export function RupiahInput({
  id,
  name,
  label,
  value,
  onValueChange,
  required = false,
  describedBy,
  placeholder = "0",
  compact = false,
  className = "",
  ariaLabel,
}: RupiahInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className={className}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-bold text-ink"
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 font-semibold text-ink-muted ${
            compact ? "left-2.5 text-xs" : "left-3.5 text-sm"
          }`}
        >
          Rp
        </span>
        <input
          id={inputId}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required={required}
          aria-label={ariaLabel}
          aria-describedby={describedBy}
          placeholder={placeholder}
          value={formatDigits(value)}
          onChange={(e) => {
            const rawDigits = e.target.value.replace(/\D/g, "");
            if (!rawDigits) {
              onValueChange(0);
              return;
            }
            const parsed = Number(rawDigits);
            if (Number.isFinite(parsed)) {
              onValueChange(parsed);
            }
          }}
          className={`w-full rounded-xl border border-border-soft bg-white font-semibold text-ink placeholder:text-ink-muted/60 focus:border-brand-dark ${
            compact
              ? "min-h-10 pl-8 pr-3 text-right text-sm"
              : "min-h-12 pl-10 pr-3.5 text-sm"
          }`}
        />
      </div>
    </div>
  );
}

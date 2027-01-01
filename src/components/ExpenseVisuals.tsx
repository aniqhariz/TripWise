"use client";

import React, { useState } from "react";
import { formatRupiahCompact } from "@/lib/format";
import type { DailyExpensePoint, PlanBreakdown } from "@/types/trip";

export function ExpenseBubbleChart({ breakdown }: { breakdown: PlanBreakdown }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
        Porsi Pengeluaran
      </p>

      <div className="relative mx-auto my-0.5 h-[112px] w-[176px]">
        <div
          className="absolute left-1/2 top-0 flex h-[70px] w-[70px] -translate-x-1/2 flex-col items-center justify-center rounded-full border-2 border-white bg-brand-dark text-white shadow-sm"
          title={`Hotel: ${breakdown.hotelSharePct}%`}
        >
          <span className="font-display text-base font-bold leading-none">
            {breakdown.hotelSharePct}%
          </span>
        </div>

        <div
          className="absolute bottom-0.5 left-2 flex h-[58px] w-[58px] flex-col items-center justify-center rounded-full border-2 border-white bg-brand-mid text-white shadow-sm"
          title={`Wisata & Makan: ${breakdown.wisataMakanSharePct}%`}
        >
          <span className="font-display text-sm font-bold leading-none">
            {breakdown.wisataMakanSharePct}%
          </span>
        </div>

        <div
          className="absolute bottom-0 right-2 flex h-[50px] w-[50px] flex-col items-center justify-center rounded-full border-2 border-white bg-brand-light text-navy shadow-sm"
          title={`Transport: ${breakdown.transportSharePct}%`}
        >
          <span className="font-display text-xs font-bold leading-none">
            {breakdown.transportSharePct}%
          </span>
        </div>
      </div>

      <ul className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-semibold text-ink-muted">
        <li className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-brand-dark" aria-hidden="true" />
          Hotel
        </li>
        <li className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-brand-mid" aria-hidden="true" />
          Wisata
        </li>
        <li className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-brand-light" aria-hidden="true" />
          Transport
        </li>
      </ul>
    </div>
  );
}

export function DailySpendingWave({
  points,
  totalAmount,
}: {
  points: DailyExpensePoint[];
  totalAmount: number;
}) {
  const [activeIndex, setActiveIndex] = useState(
    Math.min(1, Math.max(0, points.length - 1)),
  );

  const safePoints =
    points.length > 0 ? points : [{ day: 1, label: "Hari 1", amount: totalAmount }];
  const maxVal = Math.max(...safePoints.map((p) => p.amount), 1);
  const minVal = Math.min(...safePoints.map((p) => p.amount), 0);
  const baseVal = safePoints.length > 1 ? Math.max(0, minVal * 0.72) : 0;
  const spanVal = Math.max(1, maxVal - baseVal);

  const width = 440;
  const height = 114;
  const padX = 34;
  const padTop = 32;
  const padBottom = 14;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = safePoints.map((p, i) => {
    const x =
      safePoints.length === 1
        ? width / 2
        : padX + (i / (safePoints.length - 1)) * usableW;
    const normalized = (p.amount - baseVal) / spanVal;
    const y = padTop + usableH - normalized * usableH * 0.85;
    return { x, y, ...p };
  });

  const linePath = coords.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = coords[i - 1];
    const cpX = (prev.x + pt.x) / 2;
    return `${acc} C ${cpX} ${prev.y}, ${cpX} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - 4} L ${coords[0].x} ${height - 4} Z`;
  const activePt = coords[activeIndex] ?? coords[0];
  const tooltipW = 94;
  const tooltipX = Math.min(
    Math.max(4, activePt.x - tooltipW / 2),
    width - tooltipW - 4,
  );
  const tooltipY = Math.max(2, activePt.y - 26);

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink">
          Pengeluaran Harian
        </p>
        <span className="rounded-full border border-border-strong/60 bg-subtle px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
          {formatRupiahCompact(totalAmount)} Total
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-[106px] w-full"
          role="img"
          aria-label="Grafik pengeluaran harian per hari perjalanan"
        >
          <defs>
            <linearGradient id="twWaveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2196F3" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2196F3" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {coords.map((pt) => (
            <line
              key={pt.day}
              x1={pt.x}
              y1={pt.y}
              x2={pt.x}
              y2={height - 4}
              stroke={pt.day === activePt.day ? "#90CAF9" : "#D3E4F8"}
              strokeWidth={pt.day === activePt.day ? "1.5" : "1"}
              strokeDasharray="3 3"
            />
          ))}

          <path d={areaPath} fill="url(#twWaveGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#0D47A1"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Active point floating tooltip */}
          <g pointerEvents="none">
            <rect
              x={tooltipX}
              y={tooltipY}
              width={tooltipW}
              height={19}
              rx={9.5}
              fill="#0A1F3D"
            />
            <text
              x={tooltipX + tooltipW / 2}
              y={tooltipY + 13}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
            >
              {activePt.label}: {formatRupiahCompact(activePt.amount)}
            </text>
          </g>

          {coords.map((pt, i) => {
            const isSel = i === activeIndex;
            return (
              <circle
                key={pt.day}
                cx={pt.x}
                cy={pt.y}
                r={isSel ? 6 : 4.5}
                fill={isSel ? "#2196F3" : "#0D47A1"}
                stroke="#FFFFFF"
                strokeWidth="2"
                role="button"
                tabIndex={0}
                aria-label={`${pt.label}: ${formatRupiahCompact(pt.amount)}`}
                onClick={() => setActiveIndex(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(i);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              />
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {safePoints.map((pt, i) => (
          <button
            key={pt.day}
            type="button"
            onClick={() => setActiveIndex(i)}
            className={`min-h-8 rounded-full border px-2.5 transition-colors ${
              activePt.day === pt.day
                ? "border-brand-strong bg-subtle font-bold text-brand-dark"
                : "border-transparent font-medium text-ink-muted hover:bg-canvas hover:text-ink"
            }`}
          >
            {pt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

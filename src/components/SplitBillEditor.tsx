"use client";

import React, { useState } from "react";
import { Check, Copy, Plus, Trash2, Users } from "lucide-react";
import { RupiahInput } from "@/components/RupiahInput";
import { formatRupiah, makeInitials } from "@/lib/format";
import type { SplitBillState, SplitMember } from "@/types/trip";

interface SplitBillEditorProps {
  grandTotal: number;
  tripLabel: string;
  value: SplitBillState;
  onChange: (next: SplitBillState) => void;
}

export function SplitBillEditor({
  grandTotal,
  tripLabel,
  value,
  onChange,
}: SplitBillEditorProps) {
  const [copied, setCopied] = useState(false);
  const count = Math.max(1, value.members.length);
  const equalBase = Math.floor(grandTotal / count);
  const equalRemainder = grandTotal - equalBase * count;

  const getMemberShare = (member: SplitMember, index: number) => {
    if (value.mode === "equal") {
      return equalBase + (index < equalRemainder ? 1 : 0);
    }
    return member.customAmount ?? equalBase;
  };

  const assignedTotal = value.members.reduce(
    (sum, m, idx) => sum + getMemberShare(m, idx),
    0,
  );
  const diff = grandTotal - assignedTotal;
  const paidCount = value.members.filter((m) => m.paid).length;

  const setMode = (mode: "equal" | "custom") => {
    if (mode === "custom") {
      onChange({
        mode: "custom",
        members: value.members.map((m, idx) => ({
          ...m,
          customAmount: m.customAmount ?? getMemberShare(m, idx),
        })),
      });
    } else {
      onChange({ ...value, mode: "equal" });
    }
  };

  const handleNormalizeEqual = () => {
    onChange({
      mode: "equal",
      members: value.members.map((m) => ({ ...m, customAmount: null })),
    });
  };

  const updateMember = (id: string, patch: Partial<SplitMember>) => {
    onChange({
      ...value,
      members: value.members.map((m, idx) => {
        if (m.id !== id) return m;
        const updated = { ...m, ...patch };
        if (patch.name !== undefined) {
          updated.initials = makeInitials(patch.name, idx);
        }
        return updated;
      }),
    });
  };

  const addMember = () => {
    const idx = value.members.length;
    onChange({
      ...value,
      members: [
        ...value.members,
        {
          id: `m-${Date.now()}`,
          initials: `A${idx + 1}`,
          name: `Anggota ${idx + 1}`,
          customAmount: value.mode === "custom" ? 0 : null,
          paid: false,
        },
      ],
    });
  };

  const removeMember = (id: string) => {
    if (value.members.length <= 1) return;
    onChange({
      ...value,
      members: value.members.filter((m) => m.id !== id),
    });
  };

  const handleCopySummary = async () => {
    const lines = [
      `Ringkasan Split Bill TripWise - ${tripLabel}`,
      `Total Trip: ${formatRupiah(grandTotal)} (${value.members.length} orang)`,
      ...value.members.map(
        (m, idx) =>
          `- ${m.name}: ${formatRupiah(getMemberShare(m, idx))} (${m.paid ? "Lunas" : "Belum Lunas"})`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border-soft bg-canvas p-1">
          <button
            type="button"
            onClick={() => setMode("equal")}
            className={`min-h-9 rounded-md px-4 text-xs font-bold transition-colors ${
              value.mode === "equal"
                ? "bg-brand-dark text-white"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Bagi Rata
          </button>
          <button
            type="button"
            onClick={() => setMode("custom")}
            className={`min-h-9 rounded-md px-4 text-xs font-bold transition-colors ${
              value.mode === "custom"
                ? "bg-brand-dark text-white"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Nominal Kustom
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addMember}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border-soft bg-white px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Anggota
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-subtle px-3.5 text-xs font-bold text-brand-dark transition-colors hover:bg-brand-light/40"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span role="status">{copied ? "Tersalin" : "Salin Ringkasan"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-soft bg-canvas p-4 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Total Pengeluaran
          </p>
          <p className="font-display text-lg font-bold text-ink">
            {formatRupiah(grandTotal)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Status Pembayaran
          </p>
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-dark">
            <Users className="h-4 w-4" aria-hidden="true" />
            {paidCount} dari {value.members.length} Lunas
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {diff === 0 ? "Selisih" : diff > 0 ? "Belum Dialokasikan" : "Kelebihan"}
          </p>
          <p
            className={`font-display text-lg font-bold ${
              diff === 0 ? "text-[#0F7B4D]" : "text-red-700"
            }`}
          >
            {diff === 0 ? "Pas (Rp 0)" : formatRupiah(Math.abs(diff))}
          </p>
        </div>
      </div>

      {value.mode === "custom" ? (
        <div className="space-y-2 rounded-xl border border-border-soft bg-canvas px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink">
              Alokasi Dana:{" "}
              <strong className="text-brand-dark">
                {formatRupiah(assignedTotal)}
              </strong>{" "}
              / {formatRupiah(grandTotal)}
            </span>
            <span
              className={`font-bold ${
                diff === 0
                  ? "text-[#0F7B4D]"
                  : diff > 0
                    ? "text-amber-800"
                    : "text-red-700"
              }`}
            >
              {Math.round((assignedTotal / Math.max(1, grandTotal)) * 100)}%
            </span>
          </div>
          <progress
            className="tw-progress"
            aria-label="Progres alokasi split bill kustom"
            value={Math.min(assignedTotal, Math.max(1, grandTotal))}
            max={Math.max(1, grandTotal)}
            style={
              {
                "--progress-bar-fill":
                  diff === 0 ? "#0f7b4d" : diff > 0 ? "#d97706" : "#c62828",
              } as React.CSSProperties
            }
          />
          {diff !== 0 ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs font-medium text-amber-900"
            >
              <span>
                Total pembagian kustom belum sama dengan total trip (selisih{" "}
                {formatRupiah(Math.abs(diff))}).
              </span>
              <button
                type="button"
                onClick={handleNormalizeEqual}
                className="font-bold underline hover:no-underline"
              >
                Bagi rata otomatis
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <ul className="space-y-2">
        {value.members.map((member, idx) => {
          const share = getMemberShare(member, idx);
          const avatarBg = [
            "bg-brand-dark text-white",
            "bg-brand-mid text-white",
            "bg-brand-light text-navy",
            "bg-subtle text-brand-dark",
          ][idx % 4];

          return (
            <li
              key={member.id}
              className="flex flex-col gap-3 rounded-xl border border-border-soft bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarBg}`}
                >
                  {member.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <label htmlFor={`member-name-${member.id}`} className="sr-only">
                    Nama anggota {idx + 1}
                  </label>
                  <input
                    id={`member-name-${member.id}`}
                    type="text"
                    value={member.name}
                    onChange={(e) => updateMember(member.id, { name: e.target.value })}
                    className="min-h-10 w-full max-w-[200px] rounded-lg border border-transparent bg-canvas px-3 text-sm font-semibold text-ink focus:border-brand-mid focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {value.mode === "custom" ? (
                  <RupiahInput
                    value={share}
                    onValueChange={(nextAmount) =>
                      updateMember(member.id, {
                        customAmount: nextAmount,
                      })
                    }
                    ariaLabel={`Nominal patungan ${member.name}`}
                    compact
                    className="w-36"
                  />
                ) : (
                  <span className="min-w-[128px] text-right font-display text-base font-bold text-brand-dark">
                    {formatRupiah(share)}
                  </span>
                )}

                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border-soft bg-canvas px-3 text-xs font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={member.paid}
                    onChange={(e) => updateMember(member.id, { paid: e.target.checked })}
                    className="h-4 w-4 accent-brand-dark"
                  />
                  <span>{member.paid ? "Lunas" : "Belum"}</span>
                </label>

                {value.members.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeMember(member.id)}
                    aria-label={`Hapus ${member.name}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

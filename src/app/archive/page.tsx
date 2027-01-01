"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Calendar, Copy, Eye, Trash2, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useTripWise } from "@/context/TripWiseContext";
import { resolveCity } from "@/lib/dynamic-city";
import { formatDateRangeId, formatRupiah } from "@/lib/format";
import type { SavedTripRecord } from "@/types/trip";

export default function ArchivePage() {
  const router = useRouter();
  const { state, duplicateArchivedTrip, deleteArchivedTrip } = useTripWise();

  const [detailTrip, setDetailTrip] = useState<SavedTripRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedTripRecord | null>(null);

  const handleDuplicate = (tripId: string) => {
    const next = duplicateArchivedTrip(tripId);
    if (next) {
      router.push("/trips");
    }
  };

  const totalArchivedCost = state.archivedTrips.reduce((sum, rec) => {
    const p =
      rec.plans.find((pl) => pl.code === rec.activePlanCode) ?? rec.plans[0];
    return sum + (p?.breakdown.grandTotal ?? 0);
  }, 0);
  const uniqueCitiesCount = new Set(
    state.archivedTrips.map((rec) => rec.params.cityId),
  ).size;

  return (
    <AppShell>
      <div className="space-y-5 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-[26px]">
              Archive Trip Selesai
            </h1>
            <p className="mt-0.5 text-sm text-ink-muted">
              Perjalanan yang sudah diarsipkan dari Dashboard tersimpan di sini.
            </p>
          </div>
        </header>

        {state.archivedTrips.length > 0 ? (
          <section
            aria-label="Ringkasan riwayat trip"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <div className="tw-card rounded-[18px] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Trip Selesai
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-ink">
                {state.archivedTrips.length}
              </p>
            </div>
            <div className="tw-card rounded-[18px] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Kota Dikunjungi
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-brand-dark">
                {uniqueCitiesCount}
              </p>
            </div>
            <div className="tw-card rounded-[18px] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Total Riwayat Biaya
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-brand-dark">
                {formatRupiah(totalArchivedCost)}
              </p>
            </div>
          </section>
        ) : null}

        {state.archivedTrips.length === 0 ? (
          <section className="tw-card flex flex-col items-center rounded-[20px] p-10 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-brand-dark">
              <Archive className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-4 text-xl font-bold text-ink">
              Belum Ada Trip di Archive
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-muted">
              Klik <strong>Arsipkan Trip Selesai</strong> di Dashboard setelah
              perjalanan selesai agar riwayat biaya dan split bill tercatat di sini.
            </p>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {state.archivedTrips.map((record) => {
              const city = resolveCity(record.params.cityId);
              const plan =
                record.plans.find((p) => p.code === record.activePlanCode) ??
                record.plans[0];
              const paidCount = record.splitBill.members.filter((m) => m.paid).length;

              return (
                <article
                  key={record.id}
                  className="tw-card-interactive flex flex-col overflow-hidden rounded-[20px]"
                >
                  <div className="relative h-44 w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={city.heroImage}
                      alt={`Foto trip ${city.name}`}
                      width={520}
                      height={352}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
                    <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between">
                      <span className="rounded-full bg-navy/75 px-3 py-1 text-[11px] font-bold text-white">
                        Plan {record.activePlanCode} · Selesai
                      </span>
                      {record.isDemo ? (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-brand-dark">
                          Contoh Data
                        </span>
                      ) : null}
                    </div>
                    <div className="bottom-3.5 left-4 right-4 absolute text-white">
                      <h2 className="font-display text-lg font-bold">{city.name}</h2>
                      <p className="text-xs text-subtle">
                        {plan.hotel.name} · {plan.selectedRoom.roomType}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div className="space-y-2 text-xs text-ink-muted">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                        <span>
                          {formatDateRangeId(
                            record.params.departureDate,
                            record.params.totalDays,
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                        <span>
                          {record.splitBill.members.length} anggota · {paidCount}/
                          {record.splitBill.members.length} lunas
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2.5">
                        <span className="font-semibold text-ink-muted">Total Akhir</span>
                        <span className="font-display text-base font-bold text-brand-dark">
                          {formatRupiah(plan.breakdown.grandTotal)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailTrip(record)}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border-soft bg-white px-3 text-xs font-bold text-ink transition-colors hover:bg-subtle"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Ringkasan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(record.id)}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-dark px-3 text-xs font-bold text-white transition-colors hover:bg-[#09367d]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Duplikasi
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(record)}
                        aria-label={`Hapus arsip ${city.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-soft bg-white text-red-700 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(detailTrip)}
        title={
          detailTrip
            ? `Ringkasan Trip ${resolveCity(detailTrip.params.cityId).name}`
            : "Ringkasan Trip"
        }
        description={
          detailTrip
            ? `${formatDateRangeId(detailTrip.params.departureDate, detailTrip.params.totalDays)} · Plan ${detailTrip.activePlanCode}`
            : ""
        }
        confirmLabel="Duplikasi ke Rencana Baru"
        cancelLabel="Tutup"
        onConfirm={() => {
          if (detailTrip) handleDuplicate(detailTrip.id);
        }}
        onClose={() => setDetailTrip(null)}
      >
        {detailTrip ? (() => {
          const plan =
            detailTrip.plans.find((p) => p.code === detailTrip.activePlanCode) ??
            detailTrip.plans[0];
          return (
            <div className="space-y-3 text-sm">
              <div className="space-y-1.5 rounded-xl bg-canvas p-3.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Penginapan</span>
                  <span className="text-right font-bold text-ink">
                    {plan.hotel.name} ({plan.selectedRoom.roomType})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Transportasi</span>
                  <span className="text-right font-bold text-ink">
                    {plan.transport.name} dari {plan.transport.originCity} (
                    {plan.transportUnits}{" "}
                    {plan.transport.pricingUnit === "per_person" ? "tiket" : "armada"})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Hotel ({plan.nights} mlm)</span>
                  <span className="font-semibold text-ink">
                    {formatRupiah(plan.breakdown.hotelTotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Wisata &amp; Makan</span>
                  <span className="font-semibold text-ink">
                    {formatRupiah(
                      plan.breakdown.destinationsTotal + plan.breakdown.mealsTotal,
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border-soft pt-2 font-bold text-brand-dark">
                  <span>Total Keseluruhan</span>
                  <span>{formatRupiah(plan.breakdown.grandTotal)}</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-ink">Daftar Anggota</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {detailTrip.splitBill.members.map((m) => (
                    <li
                      key={m.id}
                      className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-semibold text-brand-dark"
                    >
                      {m.name} ({m.paid ? "Lunas" : "Belum"})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })() : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Trip dari Archive?"
        description="Riwayat perjalanan yang dihapus tidak bisa dikembalikan."
        confirmLabel="Hapus Permanen"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) deleteArchivedTrip(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}

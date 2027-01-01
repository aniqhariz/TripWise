"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Bell, Compass, FileText, MapPin, Plus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  DailySpendingWave,
  ExpenseBubbleChart,
} from "@/components/ExpenseVisuals";
import type { MapMarkerPoint } from "@/components/InteractiveMap";

const InteractiveMap = dynamic(
  () => import("@/components/InteractiveMap").then((mod) => mod.InteractiveMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#E7F2FF] text-xs font-semibold text-ink-muted">
        Memuat peta...
      </div>
    ),
  },
);
import { SplitBillEditor } from "@/components/SplitBillEditor";
import { useTripWise } from "@/context/TripWiseContext";
import { FACILITY_LABELS } from "@/data/mock-dataset";
import { resolveCity } from "@/lib/dynamic-city";
import {
  addDays,
  formatDateRangeId,
  formatRupiah,
  formatShortDateId,
  getTimeGreeting,
} from "@/lib/format";

export default function DashboardPage() {
  const router = useRouter();
  const {
    state,
    archiveActiveTrip,
    updateSplitBill,
    loadDemoTrip,
  } = useTripWise();

  const [selectedDay, setSelectedDay] = useState(1);
  const [splitOpen, setSplitOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [mobileNotifOpen, setMobileNotifOpen] = useState(false);

  const greetingPrefix = useMemo(() => getTimeGreeting(), []);

  if (!state.activeTrip) {
    return (
      <AppShell>
        {/* 02A - Dashboard Empty State */}
        <section className="mx-auto flex min-h-[70dvh] max-w-2xl flex-col items-center justify-center py-8">
          <div className="tw-card w-full rounded-[22px] p-8 text-center sm:p-10">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-subtle text-brand-dark">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-brand-text">
              {greetingPrefix}, {state.user?.displayName || "Traveler"}
            </p>
            <h1 className="font-display mt-2 text-2xl font-bold text-ink sm:text-3xl">
              Belum Ada Trip yang Sedang Berjalan
            </h1>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted">
              Mulai rencana perjalanan baru di menu <strong>Your Trips</strong>.
              Pilih kota, tanggal, jumlah anggota, dan batas budget untuk
              mendapatkan perbandingan 3 paket otomatis.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/trips?new=1"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-6 text-sm font-bold text-white transition-colors hover:bg-[#09367d] sm:w-auto"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Mulai Rencana Perjalanan
              </Link>
              <button
                type="button"
                onClick={loadDemoTrip}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-border-strong bg-white px-6 text-sm font-bold text-brand-dark transition-colors hover:bg-subtle sm:w-auto"
              >
                Muat Data Contoh Bandung
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 border-t border-border-soft pt-5 text-xs text-ink-muted">
              <Link
                href="/discover"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-canvas px-3.5 font-semibold text-ink transition-colors hover:bg-subtle"
              >
                <MapPin className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                Lihat Peta Discover
              </Link>
              {state.drafts.length > 0 ? (
                <Link
                  href="/trips"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-canvas px-3.5 font-semibold text-brand-dark transition-colors hover:bg-subtle"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Lanjutkan {state.drafts.length} Draft Tersimpan
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  const trip = state.activeTrip;
  const city = resolveCity(trip.params.cityId);
  const plan =
    trip.plans.find((p) => p.code === trip.activePlanCode) ?? trip.plans[0];
  const dateRangeLabel = formatDateRangeId(plan.departureDate, plan.totalDays);

  const memberCount = trip.splitBill.members.length;
  const perPersonEqual = Math.round(
    plan.breakdown.grandTotal / Math.max(1, memberCount),
  );

  const calendarDays = Array.from({ length: Math.max(5, plan.totalDays + 2) }, (_, i) => {
    const offset = i - 1;
    const d = addDays(plan.departureDate, offset);
    const short = formatShortDateId(d);
    const tripDayIndex = offset + 1;
    const isTripDay = tripDayIndex >= 1 && tripDayIndex <= plan.totalDays;
    return {
      offset,
      dayName: short.dayName,
      dayNum: short.dayNum,
      monthShort: short.monthShort,
      year: short.year,
      tripDayIndex,
      isTripDay,
    };
  }).slice(0, 5);

  const clampedDay = Math.min(Math.max(1, selectedDay), plan.totalDays);
  const dayTimeline = plan.timeline.filter((entry) => entry.day === clampedDay);
  const firstMonthYear = formatShortDateId(addDays(plan.departureDate, 0));

  const remainingPlans = trip.plans.filter((p) => p.code !== plan.code);
  const remainingLabel =
    remainingPlans.length === 2
      ? `Plan ${remainingPlans[0].code} & ${remainingPlans[1].code}`
      : "Opsi Lain";

  const spotCards = [
    ...plan.destinations.slice(0, 2).map((d) => ({
      id: d.id,
      title: d.shortName,
      subtitle: `${plan.memberCount} Pax · ${formatRupiah(d.ticketPricePerPax * plan.memberCount)}`,
      image: d.imageUrl,
    })),
    {
      id: plan.hotel.id,
      title: plan.hotel.name,
      subtitle: `${plan.roomsNeeded} ${plan.selectedRoom.roomType} · ${formatRupiah(plan.breakdown.hotelTotal)}`,
      image: plan.hotel.imageUrl,
    },
  ];

  const facilitySummary = [
    plan.selectedRoom.bedType,
    ...plan.selectedRoom.facilities.map((f) => FACILITY_LABELS[f] ?? f),
  ].join(" · ");

  const routeMapPoints: MapMarkerPoint[] = [
    {
      id: `hub-${city.id}`,
      label: city.defaultHubCode,
      subtitle: city.defaultHubName,
      lat: city.hubLat,
      lng: city.hubLng,
      kind: "hub",
    },
    ...plan.destinations.map((d) => ({
      id: d.id,
      label: d.shortName,
      subtitle: d.category,
      pricePerPax: d.ticketPricePerPax,
      lat: d.lat,
      lng: d.lng,
      kind: "destination" as const,
    })),
  ];

  const transportUnitLabel =
    plan.transport.pricingUnit === "per_person" ? "Tiket" : "Armada";

  const firstDaySchedule = plan.timeline.filter((t) => t.day === 1).slice(0, 2);
  const firstDayShortDate = formatShortDateId(addDays(plan.departureDate, 0));
  const userName = state.user?.displayName || "Traveler";
  const mobileTitleGreeting = `${greetingPrefix}, ${userName}`;

  return (
    <AppShell>
      {/* ===================== MOBILE & TABLET BENTO (<xl, matches Figma 103:613) ===================== */}
      <div className="space-y-3.5 pb-6 xl:hidden">
        {/* Greeting Header (single avatar lives in AppShell top bar) */}
        <header className="relative flex items-center justify-between gap-3 pt-0.5">
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl font-bold tracking-tight text-ink">
              {mobileTitleGreeting}
            </h1>
            <p className="truncate text-xs font-medium text-ink-muted">
              Rencana {city.name} · Plan {plan.code} Aktif · {dateRangeLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileNotifOpen((v) => !v)}
            aria-expanded={mobileNotifOpen}
            aria-label="Notifikasi"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-soft bg-white text-ink shadow-xs"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>

          {mobileNotifOpen ? (
            <div className="absolute right-0 top-13 z-20 w-72 rounded-xl border border-border-soft bg-white p-3.5 text-xs shadow-lg">
              <p className="font-bold text-ink">Status Trip</p>
              <p className="mt-1 text-ink-muted">
                Trip {city.name} (Plan {plan.code}) aktif. {remainingLabel} masih
                tersimpan di menu Your Trips.
              </p>
            </div>
          ) : null}
        </header>

        {/* Responsive tablet 2-col / mobile 1-col arrangement */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Hero Scenic Card + Weather Pill */}
          <section className="relative h-[196px] overflow-hidden rounded-[20px] bg-navy md:h-full md:min-h-[220px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={city.heroImage}
              alt={`Panorama ${city.name}`}
              width={600}
              height={320}
              fetchPriority="high"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/40 to-navy/20" />

            <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
              <span className="rounded-full border border-white/30 bg-navy/70 px-3 py-1 text-[11px] font-semibold text-white">
                {dateRangeLabel} · {plan.memberCount} Org
              </span>
              <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-navy">
                {city.weatherTempC}°C · {city.weatherCondition}
              </span>
            </div>

            <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-brand-light">
                  Destinasi Utama
                </p>
                <p className="font-display truncate text-xl font-bold text-white">
                  Explore {city.name}
                </p>
                <p className="truncate text-[11px] text-subtle">
                  {plan.destinations.map((d) => d.shortName).join(" · ")}
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-white px-4 text-xs font-bold text-brand-dark hover:bg-subtle"
              >
                Peta
              </Link>
            </div>
          </section>

          {/* Two-Column Summary Row */}
          <div className="grid grid-cols-2 gap-3">
            <section className="tw-card flex flex-col justify-between rounded-[20px] p-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                  Total Plan {plan.code}
                </p>
                <p className="font-display mt-1 text-lg font-bold leading-tight text-brand-dark">
                  {formatRupiah(plan.breakdown.grandTotal)}
                </p>
              </div>

              <div className="my-2.5">
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    plan.breakdown.isWithinBudget
                      ? "bg-[#E8F8F0] text-[#0F7B4D]"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {plan.breakdown.isWithinBudget ? "Sisa" : "Lebih"}{" "}
                  {formatRupiah(Math.abs(plan.breakdown.remainingBudget))}
                </span>
              </div>

              <div>
                <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full">
                  <span
                    className="rounded-full bg-brand-dark"
                    style={{ width: `${plan.breakdown.hotelSharePct}%` }}
                  />
                  <span
                    className="rounded-full bg-brand-mid"
                    style={{ width: `${plan.breakdown.wisataMakanSharePct}%` }}
                  />
                  <span
                    className="rounded-full bg-brand-light"
                    style={{ width: `${plan.breakdown.transportSharePct}%` }}
                  />
                </div>
                <p className="mt-1.5 whitespace-nowrap text-[9.5px] font-medium tracking-tight text-ink-muted">
                  {plan.breakdown.hotelSharePct}% Htl · {plan.breakdown.wisataMakanSharePct}% Wst · {plan.breakdown.transportSharePct}% Trsp
                </p>
              </div>
            </section>

            <section className="flex flex-col justify-between rounded-[20px] bg-brand-dark p-3.5 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-brand-light">
                  Transport · Plan {plan.code}
                </p>
                <p className="font-display mt-1 text-[15px] font-bold leading-tight">
                  {plan.transport.originCode} ⇄ {plan.transport.destinationCode}
                </p>
                <p className="mt-1 text-[10.5px] leading-snug text-subtle">
                  {plan.transport.name} ({plan.transportUnits} {transportUnitLabel})
                  <br />
                  {formatRupiah(plan.breakdown.transportTotal)}
                </p>
              </div>

              <div className="mt-3 rounded-lg bg-white/15 p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wide text-brand-light">
                  Hari 1 ({firstDayShortDate.dayNum} {firstDayShortDate.monthShort})
                </p>
                <p className="mt-0.5 text-[10px] font-semibold leading-tight text-white">
                  {firstDaySchedule[0]?.time} {plan.transport.originCode} →{" "}
                  {plan.transport.destinationCode}
                  {firstDaySchedule[1] ? ` · ${firstDaySchedule[1].time} Wisata` : ""}
                </p>
              </div>
            </section>
          </div>

          {/* Hotel Terpilih + Split Bill Link */}
          <section className="tw-card rounded-[20px] p-3.5">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={plan.hotel.imageUrl}
                alt={plan.hotel.name}
                width={160}
                height={144}
                className="h-[68px] w-[72px] shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="shrink-0 rounded-full bg-[#E8F8F0] px-2 py-0.5 text-[9.5px] font-bold text-[#0F7B4D]">
                    Penginapan Terpilih
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[10px] font-bold text-brand-dark">
                    {formatRupiah(plan.breakdown.hotelTotal)}
                  </span>
                </div>
                <h2 className="font-display mt-1 truncate text-[15px] font-bold text-ink">
                  {plan.hotel.name}
                </h2>
                <p className="text-[11px] font-medium text-ink-muted">
                  {plan.roomsNeeded} Kmr · {plan.selectedRoom.roomType} (
                  {plan.selectedRoom.bedType})
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {plan.selectedRoom.facilities.map((f) => (
                    <span
                      key={f}
                      className="rounded-md bg-subtle/85 px-2 py-0.5 text-[10px] font-semibold text-brand-dark"
                    >
                      {FACILITY_LABELS[f] ?? f}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-subtle pt-3">
              <span className="text-xs font-semibold text-ink">
                {memberCount} Anggota · {formatRupiah(perPersonEqual)} / org
              </span>
              <button
                type="button"
                onClick={() => setSplitOpen(true)}
                className="inline-flex min-h-9 items-center text-xs font-bold text-brand-text hover:underline"
              >
                Buka Split Bill
              </button>
            </div>
          </section>

          {/* Mobile Daily Spending Wave & Interactive Timeline */}
          <section className="tw-card rounded-[20px] p-4">
            <DailySpendingWave
              points={plan.dailyExpenses}
              totalAmount={plan.breakdown.grandTotal}
            />
          </section>

          <section className="tw-card rounded-[20px] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-ink">
                Timeline Harian
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: plan.totalDays }, (_, i) => i + 1).map(
                  (d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDay(d)}
                      className={`min-h-8 rounded-full border px-2.5 text-[11px] font-bold transition-colors ${
                        clampedDay === d
                          ? "border-brand-strong bg-subtle text-brand-dark"
                          : "border-transparent bg-canvas text-ink-muted"
                      }`}
                    >
                      H{d}
                    </button>
                  ),
                )}
              </div>
            </div>
            <ul className="mt-3 space-y-2">
              {dayTimeline.map((entry, idx) => (
                <li
                  key={`mob-${entry.time}-${idx}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                    entry.highlight
                      ? "bg-brand-light/55 font-semibold text-navy"
                      : "bg-subtle/60 text-ink"
                  }`}
                >
                  <span className="shrink-0 font-bold text-brand-dark">
                    {entry.time}
                  </span>
                  <span className="truncate font-medium">{entry.title}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Mobile/Tablet Live Interactive OpenStreetMap Card */}
          <section className="relative h-[204px] overflow-hidden rounded-[20px] border border-border-strong bg-[#EAF4FF] md:col-span-2">
            <InteractiveMap
              key={`mob-mini-${city.id}-${plan.code}`}
              centerLat={city.centerLat}
              centerLng={city.centerLng}
              zoom={city.defaultZoom}
              points={routeMapPoints}
              compact
              ariaLabel={`Peta rute perjalanan ${city.name}`}
            />
            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[500] flex items-center justify-between gap-2">
              <span className="rounded-lg border border-border-soft bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand-dark shadow-sm">
                Peta Rute {city.name}
              </span>
              <Link
                href="/discover"
                className="pointer-events-auto inline-flex min-h-8 items-center rounded-lg bg-brand-dark px-2.5 text-[11px] font-bold text-white shadow-sm hover:bg-[#09367d]"
              >
                Buka Peta Penuh
              </Link>
            </div>
          </section>

          {/* Dark Trip Selesai Card */}
          <section className="flex flex-col justify-between rounded-[20px] bg-navy p-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold">Trip Selesai</h2>
              <span className="text-[11px] font-medium text-brand-light">
                {remainingLabel} masih tersimpan
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <Link
                href="/trips"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-light/40 bg-white/10 px-3 text-xs font-bold text-subtle transition-colors hover:bg-white/20"
              >
                Lihat Opsi Lain
              </Link>
              <button
                type="button"
                onClick={() => setArchiveConfirmOpen(true)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-mid/70 bg-brand-dark px-3 text-xs font-bold text-white transition-colors hover:bg-[#09367d]"
              >
                Arsipkan Trip Selesai
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* ===================== DESKTOP 3-COLUMN BENTO (xl+, exact match Figma 112:858) ===================== */}
      <div className="hidden space-y-4 pb-6 xl:block">
        {/* Greeting + Financial Summary Strip */}
        <header className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-[26px] font-bold tracking-tight text-ink">
                {greetingPrefix}, {userName}
              </h1>
              <span className="rounded-full border border-border-strong/70 bg-subtle px-3 py-0.5 text-[11px] font-bold text-brand-dark">
                {city.name} · Plan {plan.code} Aktif
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              {plan.title} · {dateRangeLabel} · {plan.memberCount} Anggota · Semua
              komponen trip sudah tersusun
            </p>
          </div>

          <div className="flex items-center gap-7">
            <div className="text-right">
              <p className="text-[11px] font-medium text-ink-muted">Max Budget</p>
              <p className="font-display text-xl font-bold leading-tight text-ink">
                {formatRupiah(plan.maxBudget)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-ink-muted">
                Total Plan {plan.code}
              </p>
              <p className="font-display text-xl font-bold leading-tight text-brand-dark">
                {formatRupiah(plan.breakdown.grandTotal)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-ink-muted">
                {plan.breakdown.isWithinBudget ? "Sisa" : "Lebih"}
              </p>
              <p
                className={`font-display text-xl font-bold leading-tight ${
                  plan.breakdown.isWithinBudget ? "text-brand-text" : "text-red-700"
                }`}
              >
                {formatRupiah(Math.abs(plan.breakdown.remainingBudget))}
              </p>
            </div>
          </div>
        </header>

        {/* Main 3-Column Bento Grid matching 112:858 proportions */}
        <div className="grid grid-cols-[296px_1fr_296px] items-stretch gap-3.5">
          {/* Column 1: Explore Hero + Spot Wisata & Hotel */}
          <div className="flex flex-col gap-3.5">
            <section className="relative h-[304px] overflow-hidden rounded-[20px] bg-navy">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={city.heroImage}
                alt={`Panorama ${city.name}`}
                width={592}
                height={608}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/35 to-navy/20" />

              <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-navy/70 px-3 py-1 text-[11px] font-semibold text-white">
                {city.name} · Plan {plan.code}
              </span>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wide text-brand-light">
                  Destinasi Utama
                </p>
                <p className="font-display mt-0.5 text-[22px] font-bold leading-tight">
                  Explore {city.name}
                </p>
                <Link
                  href="/discover"
                  className="mt-2.5 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-brand-dark transition-colors hover:bg-subtle"
                >
                  Lihat Peta Discover
                </Link>
              </div>
            </section>

            <section className="tw-card flex-1 rounded-[20px] p-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wide text-ink">
                Spot Wisata &amp; Hotel
              </h2>
              <div className="mt-3 space-y-2.5">
                {spotCards.map((item) => (
                  <Link
                    key={item.id}
                    href="/discover"
                    className="group relative block h-[78px] overflow-hidden rounded-xl border border-transparent bg-navy transition-all hover:border-brand-light hover:shadow-md"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.title}
                      width={520}
                      height={156}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/55 to-navy/30" />
                    <div className="absolute bottom-2 left-3 right-3 text-white">
                      <p className="truncate text-xs font-bold">{item.title}</p>
                      <p className="truncate text-[11px] text-subtle">{item.subtitle}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Column 2: Row A + Row B + Selected Hotel */}
          <div className="flex flex-col gap-3.5">
            {/* Row A: Bubbles + Weather Frosted Orb + People/Split Bill */}
            <div className="grid grid-cols-3 gap-3.5">
              <section className="tw-card h-[196px] rounded-[20px] p-3.5">
                <ExpenseBubbleChart breakdown={plan.breakdown} />
              </section>

              {/* Selective glass accent #1 on Desktop Dashboard: Weather Frosted Orb */}
              <section className="relative flex h-[196px] flex-col items-center justify-between overflow-hidden rounded-[20px] border border-border-strong p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={city.weatherImage}
                  alt={`Cuaca ${city.name}`}
                  width={420}
                  height={420}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-brand-dark/12" />

                <span className="relative z-10 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
                  Cuaca {city.name}
                </span>

                <div className="tw-glass-accent relative z-10 flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full shadow-md">
                  <span className="font-display text-2xl font-bold leading-none text-ink">
                    {city.weatherTempC}°C
                  </span>
                  <span className="mt-1 text-xs font-semibold text-brand-dark">
                    {city.weatherCondition}
                  </span>
                </div>

                <span className="relative z-10 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-ink">
                  {dateRangeLabel}
                </span>
              </section>

              <section className="tw-card flex h-[196px] flex-col justify-between rounded-[20px] p-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                    Anggota &amp; Split Bill
                  </p>
                  <p className="font-display mt-1.5 text-lg font-bold text-ink">
                    {memberCount} Anggota
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {trip.splitBill.members.slice(0, 5).map((m, idx) => (
                      <span
                        key={m.id}
                        title={m.name}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold ${
                          [
                            "bg-brand-dark text-white",
                            "bg-brand-mid text-white",
                            "bg-brand-light text-navy",
                            "bg-subtle text-brand-dark",
                          ][idx % 4]
                        }`}
                      >
                        {m.initials}
                      </span>
                    ))}
                    {memberCount > 5 ? (
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-[10px] font-bold text-ink-muted">
                        +{memberCount - 5}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-2.5 text-xs font-bold text-brand-dark">
                    Patungan: {formatRupiah(perPersonEqual)} / org
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSplitOpen(true)}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-brand-dark px-4 text-xs font-bold text-white transition-colors hover:bg-[#09367d]"
                >
                  Buka Split Bill
                </button>
              </section>
            </div>

            {/* Row B: Daily Spending Wave + Route Map */}
            <div className="grid grid-cols-12 gap-3.5">
              <section className="tw-card col-span-7 h-[212px] rounded-[20px] p-4">
                <DailySpendingWave
                  points={plan.dailyExpenses}
                  totalAmount={plan.breakdown.grandTotal}
                />
              </section>

              <section className="relative col-span-5 h-[212px] overflow-hidden rounded-[20px] border border-border-strong bg-[#EAF4FF]">
                <InteractiveMap
                  key={`mini-${city.id}-${plan.code}`}
                  centerLat={city.centerLat}
                  centerLng={city.centerLng}
                  zoom={city.defaultZoom}
                  points={routeMapPoints}
                  compact
                  ariaLabel={`Peta rute perjalanan ${city.name}`}
                />
                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[500] flex items-center justify-between gap-2">
                  <span className="rounded-lg border border-border-soft bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand-dark shadow-sm">
                    Rute {city.name}
                  </span>
                  <Link
                    href="/discover"
                    className="pointer-events-auto rounded-lg bg-brand-dark px-2.5 py-1 text-[10px] font-bold text-white shadow-sm hover:bg-[#09367d]"
                  >
                    Buka Peta
                  </Link>
                </div>
              </section>
            </div>

            {/* Row C: Selected Hotel Photo Card */}
            <section className="tw-card flex flex-1 items-center gap-4 rounded-[20px] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={plan.hotel.imageUrl}
                alt={plan.hotel.name}
                width={384}
                height={252}
                className="h-[126px] w-[192px] shrink-0 rounded-xl object-cover"
              />

              <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E8F8F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0F7B4D]">
                      Penginapan Terpilih
                    </span>
                    <span className="text-sm font-bold text-brand-dark">
                      {formatRupiah(plan.breakdown.hotelTotal)} ({plan.nights} mlm)
                    </span>
                  </div>

                  <h2 className="font-display mt-1.5 text-xl font-bold text-ink">
                    {plan.hotel.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {plan.roomsNeeded} × {plan.selectedRoom.roomType} · {facilitySummary} · Kapasitas{" "}
                    {plan.memberCount} orang
                  </p>
                </div>

                <div className="mt-2.5 flex justify-end">
                  <Link
                    href="/trips"
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-strong bg-white px-4 text-xs font-bold text-brand-dark transition-colors hover:bg-subtle"
                  >
                    Lihat Opsi {remainingLabel} di Your Trips
                  </Link>
                </div>
              </div>
            </section>
          </div>

          {/* Column 3: Transport Ticket + Timeline + Dark Trip Selesai Card */}
          <div className="flex flex-col gap-3.5">
            <section className="rounded-[20px] bg-brand-dark p-4 text-white">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold uppercase tracking-wide text-brand-light">
                  Tiket Transport · Plan {plan.code}
                </span>
                <span className="text-xs font-bold text-white">
                  {formatRupiah(plan.breakdown.transportTotal)}
                </span>
              </div>

              <div className="my-3 flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold">
                  {plan.transport.originCode}
                </span>
                <span className="text-[11px] font-medium text-subtle">
                  ⇄ {plan.transport.name} ⇄
                </span>
                <span className="font-display text-lg font-bold">
                  {plan.transport.destinationCode}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-white/20 pt-2 text-[11px] text-subtle">
                <span>
                  {plan.transportUnits} {transportUnitLabel} · {plan.transport.originCity}
                </span>
                <span>{dateRangeLabel}</span>
              </div>
            </section>

            <section className="tw-card flex flex-1 flex-col rounded-[20px] p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">
                  Timeline · {firstMonthYear.monthShort} {firstMonthYear.year}
                </h2>
                <span className="text-xs font-bold text-brand-text">
                  Hari 1-{plan.totalDays}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {calendarDays.map((cd) => {
                  const isActive = cd.tripDayIndex === clampedDay;
                  return (
                    <button
                      key={`${cd.dayName}-${cd.dayNum}`}
                      type="button"
                      disabled={!cd.isTripDay}
                      onClick={() => {
                        if (cd.isTripDay) setSelectedDay(cd.tripDayIndex);
                      }}
                      className={`flex flex-col items-center rounded-lg py-2 text-center transition-colors ${
                        isActive
                          ? "bg-brand-dark text-white"
                          : cd.isTripDay
                            ? "bg-subtle text-brand-dark hover:bg-brand-light/50"
                            : "bg-canvas text-ink-muted/70"
                      }`}
                    >
                      <span className="text-[10px] font-medium">{cd.dayName}</span>
                      <span className="mt-0.5 text-sm font-bold">{cd.dayNum}</span>
                    </button>
                  );
                })}
              </div>

              <ul className="mt-3.5 space-y-2">
                {dayTimeline.map((entry, idx) => (
                  <li
                    key={`${entry.time}-${idx}`}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                      entry.highlight
                        ? "bg-brand-light/65 font-semibold text-navy"
                        : "bg-subtle/75 text-ink"
                    }`}
                  >
                    <span className="shrink-0 font-bold text-brand-dark">
                      {entry.time}
                    </span>
                    <span className="truncate font-medium">{entry.title}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Dark Trip Selesai Card: exact match to user's edited Figma 112:858 */}
            <section className="rounded-[20px] bg-navy p-4 text-white">
              <p className="text-xs font-medium text-subtle">Trip Selesai</p>
              <button
                type="button"
                onClick={() => setArchiveConfirmOpen(true)}
                className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-dark px-5 text-sm font-bold text-white transition-colors hover:bg-[#09367d]"
              >
                Arsipkan Trip Selesai
              </button>
            </section>
          </div>
        </div>
      </div>

      {/* Native Split Bill Modal Dialog */}
      <dialog
        ref={(el) => {
          if (!el) return;
          if (splitOpen && !el.open) el.showModal();
          if (!splitOpen && el.open) el.close();
        }}
        aria-labelledby="split-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setSplitOpen(false);
        }}
        className="m-auto w-[min(94dvw,680px)] rounded-[22px] border border-border-soft bg-white p-6 text-ink shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1
              id="split-dialog-title"
              className="font-display text-xl font-bold text-ink"
            >
              Split Bill · {city.name} (Plan {plan.code})
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              Atur patungan rata atau nominal kustom per anggota, lalu tandai status
              pembayaran.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSplitOpen(false)}
            aria-label="Tutup modal split bill"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-soft text-ink-muted hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <SplitBillEditor
          grandTotal={plan.breakdown.grandTotal}
          tripLabel={`${city.name} (Plan ${plan.code})`}
          value={trip.splitBill}
          onChange={updateSplitBill}
        />

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setSplitOpen(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white hover:bg-[#09367d]"
          >
            Selesai
          </button>
        </div>
      </dialog>

      <ConfirmDialog
        open={archiveConfirmOpen}
        title="Arsipkan Trip Ini?"
        description={`Trip ${city.name} (Plan ${plan.code}) akan dipindahkan ke menu Archive dan Dashboard kembali kosong untuk rencana berikutnya.`}
        confirmLabel="Ya, Arsipkan"
        onConfirm={() => {
          archiveActiveTrip();
          router.push("/archive");
        }}
        onClose={() => setArchiveConfirmOpen(false)}
      />
    </AppShell>
  );
}

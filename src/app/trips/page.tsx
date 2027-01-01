"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Car,
  Check,
  FileText,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DatePickerInput } from "@/components/DatePickerInput";
import { DestinationSearchInput } from "@/components/DestinationSearchInput";
import { HotelSearchInput } from "@/components/HotelSearchInput";
import { RupiahInput } from "@/components/RupiahInput";
import { SplitBillEditor } from "@/components/SplitBillEditor";
import {
  LocationSearchInput,
  type LocationSelection,
} from "@/components/LocationSearchInput";
import { OriginSearchInput } from "@/components/OriginSearchInput";
import { TransportDropdown } from "@/components/TransportDropdown";
import { useTripWise } from "@/context/TripWiseContext";
import { FACILITY_LABELS, FACILITY_OPTIONS } from "@/data/mock-dataset";
import {
  isCsvCity,
  resolveCity,
  resolveDestinations,
  resolveHotels,
  resolveTransportOptions,
} from "@/lib/dynamic-city";
import { formatDateRangeId, formatRupiah } from "@/lib/format";
import {
  createInitialSplitBill,
  generateThreePlans,
  getEligibleRooms,
  recalculatePlan,
} from "@/lib/trip-generator";
import type {
  GeneratedPlan,
  SplitBillState,
  StayType,
  TripSearchParams,
} from "@/types/trip";

const STAY_TYPE_LABELS: Record<StayType, string> = {
  hotel: "Hotel",
  pod: "Pod / Kapsul",
  cabin: "Kabin / Glamping",
  guesthouse: "Guesthouse",
};

type TripStage = "search" | "compare" | "split" | "saved";

function makeDefaultParams(
  cityId = "bandung",
  defaults?: {
    originCity?: string;
    memberCount?: number;
    maxBudget?: number;
    facilities?: (typeof FACILITY_OPTIONS)[number]["key"][];
  },
): TripSearchParams {
  return {
    originCity: defaults?.originCity ?? "",
    cityId,
    departureDate: "2026-12-18",
    totalDays: 3,
    memberCount: defaults?.memberCount ?? 4,
    maxBudget: defaults?.maxBudget ?? 12_000_000,
    selectedDestinationIds: resolveDestinations(cityId)
      .slice(0, 2)
      .map((d) => d.id),
    requiredFacilities:
      defaults?.facilities && defaults.facilities.length > 0
        ? defaults.facilities
        : ["amenities", "wifi", "ac"],
  };
}

function resolveInitialParams(
  currentPlanning: TripSearchParams | null,
  defaults?: {
    originCity?: string;
    memberCount?: number;
    maxBudget?: number;
    facilities?: (typeof FACILITY_OPTIONS)[number]["key"][];
  },
): TripSearchParams {
  if (typeof window !== "undefined") {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("new") === "1") return makeDefaultParams("bandung", defaults);
  }
  if (currentPlanning) {
    const cityDests = resolveDestinations(currentPlanning.cityId);
    return {
      ...currentPlanning,
      originCity: currentPlanning.originCity ?? defaults?.originCity ?? "",
      selectedDestinationIds:
        currentPlanning.selectedDestinationIds.length > 0
          ? currentPlanning.selectedDestinationIds
          : cityDests.slice(0, 2).map((d) => d.id),
    };
  }
  return makeDefaultParams("bandung", defaults);
}

function resolveInitialStage(
  currentPlanning: TripSearchParams | null,
  hasActiveTrip: boolean,
): TripStage {
  if (typeof window !== "undefined") {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("new") === "1") return "search";
  }
  if (currentPlanning) return "search";
  if (hasActiveTrip) return "saved";
  return "search";
}

export default function TripsPage() {
  const { hydrated, state } = useTripWise();
  return (
    <AppShell>{hydrated && state.user ? <TripsWorkspace /> : null}</AppShell>
  );
}

function TripsWorkspace() {
  const router = useRouter();
  const {
    state,
    dataset,
    setCurrentPlanning,
    saveDraft,
    loadDraft,
    deleteDraft,
    confirmActiveTrip,
    switchActivePlan,
    updateActivePlanRentals,
    registerCustomCity,
    addCustomDestination,
  } = useTripWise();

  const userDefaults = {
    originCity: state.user?.defaultOriginCity,
    memberCount: state.user?.defaultMemberCount,
    maxBudget: state.user?.defaultBudget,
    facilities: state.user?.defaultFacilities,
  };

  const [stage, setStage] = useState<TripStage>(() =>
    resolveInitialStage(state.currentPlanning, Boolean(state.activeTrip)),
  );
  const [params, setParams] = useState<TripSearchParams>(() =>
    resolveInitialParams(state.currentPlanning, userDefaults),
  );
  const [generatedPlans, setGeneratedPlans] = useState<GeneratedPlan[]>([]);
  const [selectedPlanCode, setSelectedPlanCode] = useState<"A" | "B" | "C">("A");
  const [mobilePlanTab, setMobilePlanTab] = useState<"A" | "B" | "C">("A");
  const [splitBillDraft, setSplitBillDraft] = useState<SplitBillState>(() =>
    createInitialSplitBill(
      params.memberCount,
      state.user?.displayName || "Hadi",
    ),
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [deleteDraftId, setDeleteDraftId] = useState<string | null>(null);
  const [stayTypeFilter, setStayTypeFilter] = useState<"all" | StayType>("all");

  const city = resolveCity(params.cityId);
  const cityDestinations = useMemo(
    () => resolveDestinations(params.cityId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.cityId, state.customDestinations],
  );
  const cityHotels = useMemo(() => resolveHotels(params.cityId), [params.cityId]);
  const availableStayTypes = useMemo<StayType[]>(() => {
    const present = new Set<StayType>();
    for (const h of cityHotels) {
      present.add(h.stayType ?? "hotel");
    }
    return (["hotel", "pod", "cabin", "guesthouse"] as StayType[]).filter((st) =>
      present.has(st),
    );
  }, [cityHotels]);
  const activeStayTypeFilter: "all" | StayType =
    stayTypeFilter !== "all" && availableStayTypes.includes(stayTypeFilter)
      ? stayTypeFilter
      : "all";
  const matchedHotels = useMemo(
    () =>
      cityHotels
        .filter(
          (hotel) =>
            activeStayTypeFilter === "all" ||
            (hotel.stayType ?? "hotel") === activeStayTypeFilter,
        )
        .map((hotel) => {
          const eligibleRooms = getEligibleRooms(hotel, params.requiredFacilities);
          if (eligibleRooms.length === 0) return null;
          return { hotel, room: eligibleRooms[0] };
        })
        .filter(
          (item): item is { hotel: (typeof cityHotels)[number]; room: (typeof cityHotels)[number]["rooms"][number] } =>
            item !== null,
        )
        .sort((a, b) => a.room.pricePerNight - b.room.pricePerNight),
    [cityHotels, activeStayTypeFilter, params.requiredFacilities],
  );
  const transportOptions = useMemo(
    () =>
      resolveTransportOptions(
        params.cityId,
        params.originCity,
        params.originLat,
        params.originLng,
      ),
    [params.cityId, params.originCity, params.originLat, params.originLng],
  );
  const previewNights = Math.max(1, (Number(params.totalDays) || 1) - 1);

  const chosenPlan =
    generatedPlans.find((p) => p.code === selectedPlanCode) ?? generatedPlans[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3200);
  };

  const handleLocationSelect = (selection: LocationSelection) => {
    if (!isCsvCity(selection.city.id)) {
      registerCustomCity(selection.city);
    }
    const dests = resolveDestinations(selection.city.id);
    setStayTypeFilter("all");
    setParams((prev) => ({
      ...prev,
      cityId: selection.city.id,
      selectedDestinationIds: dests.slice(0, 2).map((d) => d.id),
      preferredHotelId: undefined,
      preferredCustomHotel: undefined,
      preferredTransportId: undefined,
    }));
  };

  const toggleDestination = (destId: string) => {
    setParams((prev) => {
      const exists = prev.selectedDestinationIds.includes(destId);
      const next = exists
        ? prev.selectedDestinationIds.filter((id) => id !== destId)
        : [...prev.selectedDestinationIds, destId];
      return {
        ...prev,
        selectedDestinationIds: next.length > 0 ? next : prev.selectedDestinationIds,
      };
    });
  };

  const toggleFacility = (key: (typeof FACILITY_OPTIONS)[number]["key"]) => {
    setParams((prev) => ({
      ...prev,
      requiredFacilities: prev.requiredFacilities.includes(key)
        ? prev.requiredFacilities.filter((f) => f !== key)
        : [...prev.requiredFacilities, key],
    }));
  };

  const handleGeneratePlans = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: TripSearchParams = {
      ...params,
      totalDays: Math.max(1, Math.min(14, Number(params.totalDays) || 1)),
      memberCount: Math.max(1, Math.min(20, Number(params.memberCount) || 1)),
      maxBudget: Math.max(250_000, Number(params.maxBudget) || 1_000_000),
    };
    setParams(cleaned);
    setCurrentPlanning(cleaned);
    const plans = generateThreePlans(cleaned);
    setGeneratedPlans(plans);
    setSelectedPlanCode("A");
    setMobilePlanTab("A");
    setSplitBillDraft(
      createInitialSplitBill(cleaned.memberCount, state.user?.displayName || "Hadi"),
    );
    setStage("compare");
  };

  const handleTogglePlanRental = (planCode: "A" | "B" | "C", destId: string) => {
    setGeneratedPlans((prev) =>
      prev.map((p) => {
        if (p.code !== planCode) return p;
        const exists = p.selectedRentalDestinationIds.includes(destId);
        const nextRentals = exists
          ? p.selectedRentalDestinationIds.filter((id) => id !== destId)
          : [...p.selectedRentalDestinationIds, destId];
        return recalculatePlan({
          ...p,
          selectedRentalDestinationIds: nextRentals,
        });
      }),
    );
  };

  const handleSelectPlanForSplit = (code: "A" | "B" | "C") => {
    setSelectedPlanCode(code);
    setSplitBillDraft(
      createInitialSplitBill(params.memberCount, state.user?.displayName || "Hadi"),
    );
    setStage("split");
  };

  const handleSaveDraft = () => {
    saveDraft(params);
    notify("Rencana berhasil disimpan ke Draft.");
  };

  const handleActivateTrip = () => {
    if (generatedPlans.length === 0) return;
    confirmActiveTrip(params, generatedPlans, selectedPlanCode, splitBillDraft);
    router.push("/dashboard");
  };

  const handleStartNewTrip = () => {
    const fresh = makeDefaultParams("bandung", userDefaults);
    setParams(fresh);
    setCurrentPlanning(fresh);
    setGeneratedPlans([]);
    setStage("search");
  };

  const handleResumeDraft = (draftId: string) => {
    const loaded = loadDraft(draftId);
    if (loaded) {
      setParams(loaded);
      setStage("search");
    }
  };

  const renderPlanCard = (plan: GeneratedPlan) => {
    const rentalDestinations = plan.destinations.filter((d) =>
      Boolean(d.optionalRental),
    );
    const isRecommended = plan.code === "A";
    const cardImage =
      plan.code === "A"
        ? plan.hotel.imageUrl
        : plan.code === "B"
          ? city.heroImage
          : (plan.destinations[0]?.imageUrl ?? city.heroImage);

    return (
      <article
        key={plan.code}
        className={`flex flex-col justify-between overflow-hidden rounded-[22px] border bg-white transition-all hover:shadow-md ${
          isRecommended
            ? "border-brand-dark shadow-[0_4px_16px_rgba(13,71,161,0.12)]"
            : "border-border-soft shadow-[0_2px_10px_rgba(10,31,61,0.04)] hover:border-brand-strong"
        }`}
      >
        <div>
          <div className="relative h-32 w-full bg-navy">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cardImage}
              alt={`${plan.hotel.name} untuk ${plan.title}`}
              width={480}
              height={220}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-navy/15" />
            <div className="absolute inset-x-3.5 top-3 flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  isRecommended
                    ? "bg-brand-dark text-white"
                    : plan.code === "B"
                      ? "bg-[#E8F8F0] text-[#0F7B4D]"
                      : "bg-white/95 text-brand-dark"
                }`}
              >
                {plan.focusLabel}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  plan.breakdown.isWithinBudget
                    ? "bg-[#E8F8F0] text-[#0F7B4D]"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {plan.breakdown.isWithinBudget ? "Masuk Budget" : "Melebihi Budget"}
              </span>
            </div>
            <h2 className="font-display absolute bottom-2.5 left-4 right-4 truncate text-base font-bold text-white">
              {plan.title}
            </h2>
          </div>

          <div className="p-5">
            <p className="text-xs leading-relaxed text-ink-muted">
              {plan.summary}
            </p>

            <div className="mt-3.5 rounded-xl border border-border-soft/70 bg-canvas p-3.5">
              <p className="text-[11px] font-semibold text-ink-muted">
                Estimasi Total Pengeluaran
              </p>
              <p className="font-display text-2xl font-bold text-brand-dark">
                {formatRupiah(plan.breakdown.grandTotal)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">
                {formatRupiah(plan.breakdown.perPerson)} / orang ·{" "}
                <strong
                  className={
                    plan.breakdown.isWithinBudget ? "text-[#0F7B4D]" : "text-red-700"
                  }
                >
                  {plan.breakdown.isWithinBudget ? "Sisa" : "Lebih"}{" "}
                  {formatRupiah(Math.abs(plan.breakdown.remainingBudget))}
                </strong>
              </p>

              {/* Mini composition bar */}
              <div className="mt-2.5 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-white">
                <span
                  className="rounded-full bg-brand-dark"
                  style={{ width: `${plan.breakdown.hotelSharePct}%` }}
                  title={`Hotel ${plan.breakdown.hotelSharePct}%`}
                />
                <span
                  className="rounded-full bg-brand-mid"
                  style={{ width: `${plan.breakdown.wisataMakanSharePct}%` }}
                  title={`Wisata & Makan ${plan.breakdown.wisataMakanSharePct}%`}
                />
                <span
                  className="rounded-full bg-brand-light"
                  style={{ width: `${plan.breakdown.transportSharePct}%` }}
                  title={`Transport ${plan.breakdown.transportSharePct}%`}
                />
              </div>
              <p className="mt-1.5 text-[10.5px] font-medium text-ink-muted">
                Hotel {plan.breakdown.hotelSharePct}% · Wisata{" "}
                {plan.breakdown.wisataMakanSharePct}% · Transport{" "}
                {plan.breakdown.transportSharePct}%
              </p>
            </div>

          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Hotel: {plan.hotel.name} · {plan.selectedRoom.roomType} ({plan.selectedRoom.bedType}, {plan.roomsNeeded} kmr × {plan.nights} mlm)
              </dt>
              <dd className="shrink-0 font-bold text-ink">
                {formatRupiah(plan.breakdown.hotelTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Transport: {plan.transport.name} dari {plan.transport.originCity} (
                {plan.transportUnits}{" "}
                {plan.transport.pricingUnit === "per_person" ? "tiket" : "armada"})
                {plan.transport.id.startsWith("est-private-") ? (
                  <span className="block text-[10.5px] font-medium text-brand-text">
                    {plan.transport.notes}
                  </span>
                ) : null}
              </dt>
              <dd className="shrink-0 font-bold text-ink">
                {formatRupiah(plan.breakdown.transportTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Tiket Wisata ({plan.destinations.length} spot × {plan.memberCount} pax)
              </dt>
              <dd className="shrink-0 font-bold text-ink">
                {formatRupiah(plan.breakdown.destinationsTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Estimasi Makan ({plan.totalDays} hari)
              </dt>
              <dd className="shrink-0 font-bold text-ink">
                {formatRupiah(plan.breakdown.mealsTotal)}
              </dd>
            </div>
            {plan.breakdown.rentalsTotal > 0 ? (
              <div className="flex justify-between gap-2 text-brand-dark">
                <dt className="font-semibold">Sewa Kendaraan Opsional</dt>
                <dd className="shrink-0 font-bold">
                  {formatRupiah(plan.breakdown.rentalsTotal)}
                </dd>
              </div>
            ) : null}
          </dl>

          {rentalDestinations.length > 0 ? (
            <div className="mt-4 space-y-2 border-t border-border-soft pt-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-dark">
                <Car className="h-3.5 w-3.5" aria-hidden="true" />
                Sewa Kendaraan Wisata (Opsional)
              </p>
              {rentalDestinations.map((dest) => {
                if (!dest.optionalRental) return null;
                const checked = plan.selectedRentalDestinationIds.includes(dest.id);
                const units = Math.max(
                  1,
                  Math.ceil(plan.memberCount / dest.optionalRental.capacity),
                );
                return (
                  <label
                    key={dest.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                      checked
                        ? "border-brand-mid bg-subtle/60"
                        : "border-border-soft bg-canvas"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleTogglePlanRental(plan.code, dest.id)}
                      className="mt-0.5 h-4 w-4 accent-brand-dark"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-ink">
                        {dest.optionalRental.label}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {dest.shortName} · {units} {dest.optionalRental.unitLabel} (
                        {formatRupiah(dest.optionalRental.pricePerUnit * units)})
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
              {plan.selectedRoom.bedType}
            </span>
            {plan.selectedRoom.facilities.map((f) => (
              <span
                key={f}
                className="rounded-md bg-subtle/80 px-2 py-0.5 text-[10px] font-semibold text-brand-dark"
              >
                {FACILITY_LABELS[f] ?? f}
              </span>
            ))}
          </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={() => handleSelectPlanForSplit(plan.code)}
            className={`inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors ${
              isRecommended
                ? "bg-brand-dark text-white hover:bg-[#09367d]"
                : "border border-brand-strong bg-subtle/50 text-brand-dark hover:bg-subtle"
            }`}
          >
            Pilih Plan {plan.code} &amp; Split Bill
          </button>
        </div>
      </article>
    );
  };

  return (
    <>
      <div className="space-y-4 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-[26px]">
              {stage === "saved"
                ? "Your Trips: Aktif & Opsi Tersisa"
                : stage === "search"
                  ? "Search Destinasi & Kebutuhan"
                  : stage === "compare"
                    ? `Bandingkan 3 Opsi Paket ${city.name}`
                    : `Rincian Akhir & Split Bill (Plan ${selectedPlanCode})`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stage !== "saved" && state.activeTrip ? (
              <button
                type="button"
                onClick={() => setStage("saved")}
                className="inline-flex min-h-10 items-center rounded-full border border-border-soft bg-white px-4 text-xs font-bold text-ink hover:bg-subtle"
              >
                Lihat Trip Aktif
              </button>
            ) : null}
            {stage === "saved" ? (
              <button
                type="button"
                onClick={handleStartNewTrip}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand-dark px-5 text-xs font-bold text-white hover:bg-[#09367d]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Buat Trip Baru
              </button>
            ) : null}
          </div>
        </header>

        {statusMsg ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#E8F8F0] px-4 py-3 text-xs font-bold text-[#0F7B4D]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {statusMsg}
          </div>
        ) : null}

        {stage !== "saved" ? (
          <nav aria-label="Tahapan perencanaan">
            <ol className="flex flex-wrap items-center gap-2 text-xs">
              {[
                { key: "search", label: "1. Search & Kebutuhan" },
                { key: "compare", label: "2. Compare Plan A/B/C" },
                { key: "split", label: "3. Rincian Akhir & Split Bill" },
              ].map((step) => {
                const active = stage === step.key;
                const enabled =
                  step.key === "search" || generatedPlans.length > 0;
                return (
                  <li key={step.key}>
                    <button
                      type="button"
                      disabled={!enabled}
                      aria-current={active ? "step" : undefined}
                      onClick={() => setStage(step.key as TripStage)}
                      className={`min-h-9 rounded-full px-4 font-bold transition-colors ${
                        active
                          ? "bg-brand-dark text-white"
                          : enabled
                            ? "bg-subtle text-brand-dark hover:bg-brand-light/50"
                            : "bg-canvas text-ink-muted"
                      }`}
                    >
                      {step.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}

        {/* STAGE 04D: Saved Active Trip & Remaining Plans */}
        {stage === "saved" && state.activeTrip ? (() => {
          const activeTrip = state.activeTrip;
          const activeCity = resolveCity(activeTrip.params.cityId);
          const currentPlan =
            activeTrip.plans.find((p) => p.code === activeTrip.activePlanCode) ??
            activeTrip.plans[0];
          const remainingPlans = activeTrip.plans.filter(
            (p) => p.code !== currentPlan.code,
          );

          return (
            <div className="space-y-5">
              <section className="overflow-hidden rounded-[20px] border border-brand-dark bg-white">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="relative h-52 md:col-span-4 md:h-auto">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeCity.heroImage}
                      alt={activeCity.name}
                      width={480}
                      height={320}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-brand-dark px-3 py-1 text-[11px] font-bold text-white">
                      Aktif di Dashboard
                    </span>
                  </div>

                  <div className="flex flex-col justify-between gap-4 p-5 md:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold text-ink">
                          {activeCity.name} - {currentPlan.title}
                        </h2>
                        <span className="font-display text-xl font-bold text-brand-dark">
                          {formatRupiah(currentPlan.breakdown.grandTotal)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-muted">
                        {formatDateRangeId(
                          currentPlan.departureDate,
                          currentPlan.totalDays,
                        )}{" "}
                        · {currentPlan.memberCount} anggota · {currentPlan.hotel.name} (
                        {currentPlan.selectedRoom.roomType}) · {currentPlan.transport.name}{" "}
                        dari {currentPlan.transport.originCity}
                      </p>

                      {currentPlan.destinations.some((d) => d.optionalRental) ? (
                        <div className="mt-3.5 flex flex-wrap gap-2">
                          {currentPlan.destinations
                            .filter((d) => d.optionalRental)
                            .map((d) => {
                              const checked =
                                currentPlan.selectedRentalDestinationIds.includes(d.id);
                              return (
                                <label
                                  key={d.id}
                                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border-soft bg-canvas px-3 text-xs font-semibold text-ink"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const next = checked
                                        ? currentPlan.selectedRentalDestinationIds.filter(
                                            (id) => id !== d.id,
                                          )
                                        : [
                                            ...currentPlan.selectedRentalDestinationIds,
                                            d.id,
                                          ];
                                      updateActivePlanRentals(currentPlan.code, next);
                                      notify("Sewa kendaraan opsional diperbarui.");
                                    }}
                                    className="h-4 w-4 accent-brand-dark"
                                  />
                                  {d.optionalRental?.label} (opsional)
                                </label>
                              );
                            })}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => router.push("/dashboard")}
                        className="inline-flex min-h-11 items-center rounded-xl bg-brand-dark px-5 text-sm font-bold text-white hover:bg-[#09367d]"
                      >
                        Buka di Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={handleStartNewTrip}
                        className="inline-flex min-h-11 items-center rounded-xl border border-border-soft bg-white px-5 text-sm font-bold text-ink hover:bg-subtle"
                      >
                        Buat Trip Baru
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Opsi Plan Lain yang Masih Tersimpan
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Aktifkan salah satu opsi sisa perbandingan jika ingin mengganti
                    rencana tanpa mengulang dari awal.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {remainingPlans.map((rp) => (
                    <article
                      key={rp.code}
                      className="tw-card-interactive flex flex-col justify-between gap-4 rounded-[20px] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-subtle px-3 py-1 text-[11px] font-bold text-brand-dark">
                            {rp.focusLabel}
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              rp.breakdown.isWithinBudget
                                ? "text-[#0F7B4D]"
                                : "text-red-700"
                            }`}
                          >
                            {rp.breakdown.isWithinBudget ? "Sisa" : "Lebih"}{" "}
                            {formatRupiah(Math.abs(rp.breakdown.remainingBudget))}
                          </span>
                        </div>
                        <h3 className="font-display mt-3 text-lg font-bold text-ink">
                          {rp.title}
                        </h3>
                        <p className="mt-1 text-xs text-ink-muted">
                          {rp.hotel.name} ({rp.selectedRoom.roomType}) ·{" "}
                          {rp.transport.name} dari {rp.transport.originCity} ·{" "}
                          {rp.destinations.length} destinasi wisata
                        </p>
                        <p className="mt-2.5 font-display text-xl font-bold text-brand-dark">
                          {formatRupiah(rp.breakdown.grandTotal)}{" "}
                          <span className="text-xs font-medium text-ink-muted">
                            ({formatRupiah(rp.breakdown.perPerson)} / org)
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          switchActivePlan(rp.code);
                          notify(`Plan ${rp.code} sekarang aktif di Dashboard.`);
                        }}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-brand-dark bg-white px-4 text-xs font-bold text-brand-dark transition-colors hover:bg-subtle"
                      >
                        Aktifkan Plan {rp.code} di Dashboard
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          );
        })() : null}

        {/* STAGE 04A: Search & Kebutuhan */}
        {stage === "search" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <form
              onSubmit={handleGeneratePlans}
              className="tw-card space-y-5 rounded-[20px] p-5 sm:p-6 lg:col-span-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <OriginSearchInput
                  id="trip-origin"
                  label="Kota Asal (Transportasi)"
                  value={params.originCity}
                  origins={dataset.origins}
                  onChange={(origin, coords) =>
                    setParams((p) => ({
                      ...p,
                      originCity: origin,
                      originLat: coords?.lat,
                      originLng: coords?.lng,
                      preferredTransportId: undefined,
                    }))
                  }
                  placeholder="Otomatis / cari kota asal..."
                />

                <LocationSearchInput
                  id="trip-city-search"
                  label="Cari Kota / Destinasi Tujuan"
                  valueLabel={city.name}
                  placeholder="Ketik kota tujuan (Bandung, Bali, Malang...)"
                  onSelect={handleLocationSelect}
                />

                <DatePickerInput
                  id="trip-date"
                  label="Tanggal Berangkat"
                  value={params.departureDate}
                  onChange={(iso) =>
                    setParams((p) => ({ ...p, departureDate: iso }))
                  }
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="trip-days" className="mb-1.5 block text-xs font-bold text-ink">
                      Total Hari
                    </label>
                    <input
                      id="trip-days"
                      type="number"
                      min={1}
                      max={14}
                      required
                      value={params.totalDays}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, totalDays: Number(e.target.value) }))
                      }
                      className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3.5 text-sm font-medium text-ink"
                    />
                  </div>

                  <div>
                    <label htmlFor="trip-members" className="mb-1.5 block text-xs font-bold text-ink">
                      Anggota
                    </label>
                    <input
                      id="trip-members"
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={params.memberCount}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, memberCount: Number(e.target.value) }))
                      }
                      className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3.5 text-sm font-medium text-ink"
                    />
                  </div>
                </div>
              </div>

              <RupiahInput
                id="trip-budget"
                label="Estimasi Batas Budget Total"
                value={params.maxBudget}
                onValueChange={(nextBudget) =>
                  setParams((p) => ({ ...p, maxBudget: nextBudget }))
                }
                required
                placeholder="12.000.000"
              />

              <DestinationSearchInput
                id="trip-dest-search"
                city={city}
                destinations={cityDestinations}
                selectedIds={params.selectedDestinationIds}
                onToggleId={toggleDestination}
                onAddCustomDestination={(newDest) => {
                  addCustomDestination(newDest);
                  setParams((prev) => ({
                    ...prev,
                    selectedDestinationIds: prev.selectedDestinationIds.includes(
                      newDest.id,
                    )
                      ? prev.selectedDestinationIds
                      : [...prev.selectedDestinationIds, newDest.id],
                  }));
                }}
              />

              <TransportDropdown
                id="pref-transport"
                label="Preferensi Transport (Opsional)"
                value={params.preferredTransportId}
                memberCount={Math.max(1, Number(params.memberCount) || 1)}
                options={transportOptions}
                onChange={(transportId) =>
                  setParams((p) => ({
                    ...p,
                    preferredTransportId: transportId,
                  }))
                }
              />

              {/* Step 1: Tipe & Kebutuhan Penginapan -> Step 2: Opsi Penginapan Sesuai Preferensi */}
              <section className="space-y-4 rounded-2xl border border-border-soft bg-canvas/70 p-4 sm:p-5">
                <fieldset>
                  <legend className="mb-1 text-xs font-bold text-ink">
                    1. Pilih Tipe &amp; Kebutuhan Penginapan
                  </legend>
                  <p className="mb-3 text-[11px] text-ink-muted">
                    Opsi penginapan di bawah otomatis menyesuaikan ketersediaan di{" "}
                    {city.name} serta fasilitas yang kamu pilih.
                  </p>

                  {availableStayTypes.length > 1 ? (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStayTypeFilter("all")}
                        className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
                          activeStayTypeFilter === "all"
                            ? "border-brand-strong bg-subtle text-brand-dark"
                            : "border-border-soft bg-white text-ink-muted hover:text-ink"
                        }`}
                      >
                        Semua Tipe
                      </button>
                      {availableStayTypes.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStayTypeFilter(st)}
                          className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
                            activeStayTypeFilter === st
                              ? "border-brand-strong bg-subtle text-brand-dark"
                              : "border-border-soft bg-white text-ink-muted hover:text-ink"
                          }`}
                        >
                          {STAY_TYPE_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {FACILITY_OPTIONS.map((opt) => {
                      const checked = params.requiredFacilities.includes(opt.key);
                      return (
                        <label
                          key={opt.key}
                          className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                            checked
                              ? "border-brand-strong bg-subtle text-brand-dark"
                              : "border-border-soft bg-white text-ink hover:bg-canvas"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFacility(opt.key)}
                            className="sr-only"
                          />
                          {checked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                          {opt.label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="space-y-3 border-t border-border-soft pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-ink">
                      2. Opsi Penginapan Sesuai Preferensi ({matchedHotels.length})
                    </p>
                    {params.preferredHotelId || params.preferredCustomHotel ? (
                      <button
                        type="button"
                        onClick={() =>
                          setParams((p) => ({
                            ...p,
                            preferredHotelId: undefined,
                            preferredCustomHotel: undefined,
                          }))
                        }
                        className="text-[11px] font-bold text-brand-text hover:underline"
                      >
                        Reset ke Otomatis
                      </button>
                    ) : null}
                  </div>

                  {matchedHotels.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {matchedHotels.map(({ hotel, room }) => {
                        const isPicked =
                          params.preferredHotelId === hotel.id &&
                          !params.preferredCustomHotel;
                        const unitsNeeded = Math.max(
                          1,
                          Math.ceil(
                            Math.max(1, Number(params.memberCount) || 1) /
                              Math.max(1, hotel.guestsPerRoom),
                          ),
                        );
                        const stayType = hotel.stayType ?? "hotel";
                        const unitWord =
                          stayType === "pod"
                            ? "pod"
                            : stayType === "cabin"
                              ? "kabin"
                              : "kmr";
                        return (
                          <button
                            key={hotel.id}
                            type="button"
                            onClick={() =>
                              setParams((p) => ({
                                ...p,
                                preferredHotelId: isPicked ? undefined : hotel.id,
                                preferredCustomHotel: undefined,
                              }))
                            }
                            className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                              isPicked
                                ? "border-brand-dark bg-subtle/70 shadow-sm"
                                : "border-border-soft bg-white hover:border-brand-strong hover:shadow-xs"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="inline-block rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                                  {STAY_TYPE_LABELS[stayType]}
                                </span>
                                <p className="mt-1 truncate text-sm font-bold text-ink">
                                  {hotel.name}
                                </p>
                                <p className="truncate text-[11px] text-ink-muted">
                                  {hotel.area} · {room.roomType} ({room.bedType})
                                </p>
                              </div>
                              {isPicked ? (
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-dark text-white">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                              ) : null}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft/60 pt-2 text-[11px]">
                              <span className="font-bold text-brand-dark">
                                {formatRupiah(room.pricePerNight)} / mlm
                              </span>
                              <span className="text-ink-muted">
                                Est.{" "}
                                {formatRupiah(
                                  room.pricePerNight * unitsNeeded * previewNights,
                                )}{" "}
                                ({unitsNeeded} {unitWord} × {previewNights} mlm)
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-border-soft bg-white p-3 text-xs text-ink-muted">
                      Belum ada penginapan bawaan yang memuat seluruh kombinasi
                      tipe dan fasilitas tersebut. Coba pilih Semua Tipe, kurangi
                      centang fasilitas, atau cari penginapan lain di bawah.
                    </p>
                  )}

                  <HotelSearchInput
                    id="pref-hotel"
                    label="Atau Cari Penginapan Lain & Atur Harga"
                    city={city}
                    hotels={cityHotels}
                    requiredFacilities={params.requiredFacilities}
                    memberCount={Math.max(1, Number(params.memberCount) || 1)}
                    totalDays={Math.max(1, Number(params.totalDays) || 1)}
                    selectedHotelId={params.preferredHotelId}
                    customHotel={params.preferredCustomHotel}
                    onSelectListed={(hotelId) =>
                      setParams((p) => ({
                        ...p,
                        preferredHotelId: hotelId,
                        preferredCustomHotel: undefined,
                      }))
                    }
                    onSelectCustom={(customHotel) =>
                      setParams((p) => ({
                        ...p,
                        preferredHotelId: undefined,
                        preferredCustomHotel: customHotel,
                      }))
                    }
                  />
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-5">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border-soft bg-white px-5 text-sm font-bold text-ink hover:bg-subtle"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Simpan sebagai Draft
                </button>

                <button
                  type="submit"
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white transition-colors hover:bg-[#09367d] sm:flex-none"
                >
                  Generate 3 Opsi Paket
                </button>
              </div>
            </form>

            <aside className="lg:col-span-4">
              <div className="tw-card rounded-[20px] p-5">
                <h2 className="font-display text-base font-bold text-ink">
                  Draft Tersimpan ({state.drafts.length})
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Rencana yang belum selesai bisa disimpan sementara atau dihapus.
                </p>

                {state.drafts.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-canvas p-4 text-xs text-ink-muted">
                    Belum ada draft tersimpan. Klik <strong>Simpan sebagai Draft</strong>{" "}
                    jika kamu ingin melanjutkan nanti.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {state.drafts.map((d) => (
                      <li
                        key={d.id}
                        className="rounded-xl border border-border-soft bg-canvas p-3.5"
                      >
                        <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                          <FileText className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                          {d.label}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          Maks {formatRupiah(d.params.maxBudget)} ·{" "}
                          {formatDateRangeId(d.params.departureDate, d.params.totalDays)}
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleResumeDraft(d.id)}
                            className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-subtle px-3 text-xs font-bold text-brand-dark hover:bg-brand-light/50"
                          >
                            Lanjutkan
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteDraftId(d.id)}
                            aria-label={`Hapus ${d.label}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-soft bg-white text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        ) : null}

        {/* STAGE 04B: 3-Plan Compare */}
        {stage === "compare" && generatedPlans.length > 0 ? (
          <div className="space-y-4">
            <div className="tw-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
              <p className="font-semibold text-ink">
                Tujuan:{" "}
                <strong className="text-brand-dark">
                  {params.originCity ? `${params.originCity} ke ` : ""}
                  {city.name}
                </strong>{" "}
                ·{" "}
                {formatDateRangeId(params.departureDate, params.totalDays)} ·{" "}
                {params.memberCount} anggota · Maks {formatRupiah(params.maxBudget)}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStage("search")}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border-soft bg-white px-3.5 font-bold text-ink hover:bg-subtle"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Ubah Pencarian
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-subtle px-3.5 font-bold text-brand-dark hover:bg-brand-light/40"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Simpan Draft
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 lg:hidden">
              {generatedPlans.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => setMobilePlanTab(p.code)}
                  className={`min-h-11 rounded-xl border text-xs font-bold transition-colors ${
                    mobilePlanTab === p.code
                      ? "border-brand-strong bg-subtle text-brand-dark"
                      : "border-border-soft bg-white text-ink-muted"
                  }`}
                >
                  Plan {p.code}
                </button>
              ))}
            </div>

            <div className="lg:hidden">
              {renderPlanCard(
                generatedPlans.find((p) => p.code === mobilePlanTab) ??
                  generatedPlans[0],
              )}
            </div>

            <div className="hidden grid-cols-3 gap-4 lg:grid">
              {generatedPlans.map((plan) => renderPlanCard(plan))}
            </div>
          </div>
        ) : null}

        {/* STAGE 04C: Final Summary & Split Bill */}
        {stage === "split" && chosenPlan ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <section className="tw-card rounded-[20px] p-5 lg:col-span-4">
              <span className="rounded-full bg-brand-dark px-3 py-1 text-[11px] font-bold text-white">
                Plan {chosenPlan.code} Dipilih
              </span>
              <h2 className="font-display mt-3 text-xl font-bold text-ink">
                {city.name} - {chosenPlan.hotel.name}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                {formatDateRangeId(chosenPlan.departureDate, chosenPlan.totalDays)} ·{" "}
                {chosenPlan.selectedRoom.roomType} ({chosenPlan.selectedRoom.bedType}) ·{" "}
                {chosenPlan.transport.name} dari {chosenPlan.transport.originCity}
              </p>

              <dl className="mt-4 space-y-2 border-t border-border-soft pt-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">
                    Hotel ({chosenPlan.roomsNeeded} kmr × {chosenPlan.nights} mlm)
                  </dt>
                  <dd className="font-bold text-ink">
                    {formatRupiah(chosenPlan.breakdown.hotelTotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">
                    Transportasi ({chosenPlan.transportUnits}{" "}
                    {chosenPlan.transport.pricingUnit === "per_person"
                      ? "tiket"
                      : "armada"}
                    )
                  </dt>
                  <dd className="font-bold text-ink">
                    {formatRupiah(chosenPlan.breakdown.transportTotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Wisata</dt>
                  <dd className="font-bold text-ink">
                    {formatRupiah(chosenPlan.breakdown.destinationsTotal)}
                  </dd>
                </div>
                {chosenPlan.breakdown.rentalsTotal > 0 ? (
                  <div className="flex justify-between text-brand-dark">
                    <dt className="font-semibold">Sewa Kendaraan Opsional</dt>
                    <dd className="font-bold">
                      {formatRupiah(chosenPlan.breakdown.rentalsTotal)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Estimasi Makan</dt>
                  <dd className="font-bold text-ink">
                    {formatRupiah(chosenPlan.breakdown.mealsTotal)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border-soft pt-2.5 text-sm font-bold text-brand-dark">
                  <dt>Total Akhir</dt>
                  <dd>{formatRupiah(chosenPlan.breakdown.grandTotal)}</dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-subtle/60 p-3 text-[11px] leading-relaxed text-brand-dark">
                Dua opsi plan lainnya tetap tersimpan di halaman{" "}
                <strong>Your Trips</strong> jika sewaktu-waktu ingin dibandingkan lagi.
              </p>

              <button
                type="button"
                onClick={() => setStage("compare")}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-soft bg-white text-xs font-bold text-ink hover:bg-subtle"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Ganti Pilihan Plan
              </button>
            </section>

            <section className="tw-card rounded-[20px] p-5 lg:col-span-8">
              <div className="mb-4">
                <h2 className="font-display text-lg font-bold text-ink">
                  Fitur Split Bill (Patungan Anggota)
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Output total pengeluaran masing-masing anggota dihitung otomatis atau
                  disesuaikan manual.
                </p>
              </div>

              <SplitBillEditor
                grandTotal={chosenPlan.breakdown.grandTotal}
                tripLabel={`${city.name} (Plan ${chosenPlan.code})`}
                value={splitBillDraft}
                onChange={setSplitBillDraft}
              />

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-border-soft pt-5">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border-soft bg-white px-5 text-sm font-bold text-ink hover:bg-subtle"
                >
                  Simpan Draft
                </button>
                <button
                  type="button"
                  onClick={handleActivateTrip}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white hover:bg-[#09367d]"
                >
                  Konfirmasi &amp; Aktifkan di Dashboard
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(deleteDraftId)}
        title="Hapus Draft Ini?"
        description="Draft rencana perjalanan yang dihapus tidak bisa dikembalikan."
        confirmLabel="Hapus Draft"
        variant="danger"
        onConfirm={() => {
          if (deleteDraftId) {
            deleteDraft(deleteDraftId);
            notify("Draft berhasil dihapus.");
          }
        }}
        onClose={() => setDeleteDraftId(null)}
      />
    </>
  );
}

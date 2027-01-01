"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Car, Clock, MapPin, Plus, Ticket } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { MapMarkerPoint } from "@/components/InteractiveMap";
import {
  LocationSearchInput,
  type LocationSelection,
} from "@/components/LocationSearchInput";
import { useTripWise } from "@/context/TripWiseContext";
import {
  isCsvCity,
  resolveCity,
  resolveDestinations,
} from "@/lib/dynamic-city";
import { formatRupiah } from "@/lib/format";
import type { CityItem, DestinationCategory, DestinationItem } from "@/types/trip";

const InteractiveMap = dynamic(
  () => import("@/components/InteractiveMap").then((mod) => mod.InteractiveMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center bg-[#E7F2FF] text-xs font-semibold text-ink-muted">
        Memuat peta interaktif...
      </div>
    ),
  },
);

const CATEGORIES: Array<"Semua" | DestinationCategory> = [
  "Semua",
  "Budaya",
  "Alam",
  "Pantai",
  "Kuliner",
  "Keluarga",
];

export default function DiscoverPage() {
  const router = useRouter();
  const {
    state,
    dataset,
    registerCustomCity,
    addCustomDestination,
    prefillCityForTrip,
  } = useTripWise();

  const initialCity = state.activeTrip
    ? resolveCity(state.activeTrip.params.cityId)
    : dataset.cities[0];

  const [city, setCity] = useState<CityItem>(initialCity);
  const [category, setCategory] = useState<"Semua" | DestinationCategory>("Semua");
  const [selectedDestId, setSelectedDestId] = useState<string>("");
  const [droppedPin, setDroppedPin] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [customPinName, setCustomPinName] = useState("");
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  const cityDestinations = useMemo(
    () => resolveDestinations(city.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [city.id, state.customDestinations],
  );

  const filteredDestinations = useMemo(
    () =>
      cityDestinations.filter(
        (d) => category === "Semua" || d.category === category,
      ),
    [cityDestinations, category],
  );

  const activeDest =
    filteredDestinations.find((d) => d.id === selectedDestId) ??
    filteredDestinations[0] ??
    cityDestinations[0];

  const mapPoints = useMemo<MapMarkerPoint[]>(() => {
    const hub: MapMarkerPoint = {
      id: `hub-${city.id}`,
      label: city.defaultHubCode,
      subtitle: city.defaultHubName,
      lat: city.hubLat,
      lng: city.hubLng,
      kind: "hub",
    };
    const spots: MapMarkerPoint[] = filteredDestinations.map((d) => ({
      id: d.id,
      label: d.shortName,
      subtitle: `${d.category} · ${d.recommendedDurationHours} jam`,
      pricePerPax: d.ticketPricePerPax,
      lat: d.lat,
      lng: d.lng,
      kind: "destination",
    }));
    const list = [hub, ...spots];
    if (droppedPin) {
      list.push({
        id: "dropped-pin",
        label: droppedPin.label,
        subtitle: `${droppedPin.lat.toFixed(4)}, ${droppedPin.lng.toFixed(4)}`,
        lat: droppedPin.lat,
        lng: droppedPin.lng,
        kind: "custom",
      });
    }
    return list;
  }, [city, filteredDestinations, droppedPin]);

  const handleSearchSelect = (selection: LocationSelection) => {
    if (!isCsvCity(selection.city.id)) {
      registerCustomCity(selection.city);
    }
    setCity(selection.city);
    setCategory("Semua");
    setDroppedPin(
      selection.isLandmark
        ? {
            lat: selection.lat,
            lng: selection.lng,
            label: selection.landmarkName || selection.city.name,
          }
        : null,
    );
    const matchingSpots = resolveDestinations(selection.city.id);
    const foundLandmark = selection.landmarkName
      ? matchingSpots.find((d) => d.name === selection.landmarkName)
      : undefined;
    setSelectedDestId(foundLandmark?.id ?? matchingSpots[0]?.id ?? "");
  };

  const handleMapClick = (lat: number, lng: number) => {
    const defaultLabel = `Titik Pilihan`;
    setDroppedPin({ lat, lng, label: defaultLabel });
    setCustomPinName(`Spot ${city.name}`);
  };

  const handleSaveDroppedPin = () => {
    if (!droppedPin) return;
    if (!isCsvCity(city.id)) registerCustomCity(city);

    const name = customPinName.trim() || `Spot Pilihan ${city.name}`;
    const newDest: DestinationItem = {
      id: `pin-${Date.now()}`,
      cityId: city.id,
      name,
      shortName: name.slice(0, 18),
      category: "Alam",
      ticketPricePerPax: 30_000,
      recommendedDurationHours: 2,
      description: `Titik kustom yang dipilih langsung dari peta (${droppedPin.lat.toFixed(4)}, ${droppedPin.lng.toFixed(4)}).`,
      imageUrl: city.heroImage,
      mapX: 50,
      mapY: 50,
      lat: droppedPin.lat,
      lng: droppedPin.lng,
    };
    addCustomDestination(newDest);
    setSelectedDestId(newDest.id);
    setDroppedPin(null);
    setCustomPinName("");
    setPinNotice(`"${name}" ditambahkan ke daftar spot ${city.name}.`);
    setTimeout(() => setPinNotice(null), 3000);
  };

  const handleUseForTrip = () => {
    if (!isCsvCity(city.id)) {
      registerCustomCity(city);
    }
    prefillCityForTrip(city.id, activeDest?.id);
    router.push("/trips");
  };

  return (
    <AppShell>
      <div className="space-y-4 pb-8">
        {/* Top Search & Filter Bar (replaces rigid city dropdown/buttons!) */}
        <header className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <h1 className="font-display text-2xl font-bold text-ink">
              Discover Peta
            </h1>
            <p className="text-xs text-ink-muted">
              Cari kota mana saja atau klik langsung di peta untuk menambah titik.
            </p>
          </div>

          <div className="lg:col-span-5">
            <LocationSearchInput
              id="discover-search"
              valueLabel={city.name}
              placeholder="Cari kota atau destinasi (Bandung, Bali, Malang, Ubud...)"
              onSelect={handleSearchSelect}
              compact
            />
          </div>

          <div className="flex flex-wrap gap-1.5 lg:col-span-3 lg:justify-end">
            {CATEGORIES.slice(0, 4).map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-10 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "border-brand-strong bg-subtle text-brand-dark"
                      : "border-border-soft bg-white text-ink-muted hover:bg-canvas hover:text-ink"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </header>

        {pinNotice ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-[#E8F8F0] px-4 py-2.5 text-xs font-bold text-[#0F7B4D]"
          >
            {pinNotice}
          </div>
        ) : null}

        {/* Map-first layout with EXPLICIT non-flex height so Leaflet never collapses */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="tw-card overflow-hidden rounded-[22px] lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft bg-white px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ink">
                <MapPin className="h-4 w-4 text-brand-dark" aria-hidden="true" />
                {city.name}, {city.province} ({filteredDestinations.length} spot)
              </div>
              <span className="text-[11px] font-medium text-ink-muted">
                Klik di peta untuk pin titik baru
              </span>
            </div>

            <div className="relative h-[460px] w-full sm:h-[520px] lg:h-[600px]">
              <InteractiveMap
                key={city.id}
                centerLat={city.centerLat}
                centerLng={city.centerLng}
                zoom={city.defaultZoom}
                points={mapPoints}
                selectedId={activeDest?.id}
                onSelectPoint={setSelectedDestId}
                onMapClick={handleMapClick}
                showLayerSwitcher
                ariaLabel={`Peta interaktif destinasi wisata ${city.name}`}
              />
            </div>
          </section>

          {/* Right Inspector Panel */}
          <section className="flex flex-col gap-4 lg:col-span-4">
            {/* Custom Dropped Pin Card */}
            {droppedPin ? (
              <div className="rounded-[20px] border border-brand-mid bg-subtle/50 p-4">
                <p className="text-xs font-bold text-brand-dark">
                  Pin Baru dari Peta
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Koordinat: {droppedPin.lat.toFixed(4)}, {droppedPin.lng.toFixed(4)}
                </p>
                <label htmlFor="pin-name" className="mt-2.5 block text-[11px] font-bold text-ink">
                  Nama Spot Wisata
                </label>
                <input
                  id="pin-name"
                  type="text"
                  value={customPinName}
                  onChange={(e) => setCustomPinName(e.target.value)}
                  placeholder="Contoh: Pantai Sunset"
                  className="mt-1 min-h-10 w-full rounded-lg border border-border-soft bg-white px-3 text-xs font-medium text-ink"
                />
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveDroppedPin}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-brand-dark px-3 text-xs font-bold text-white hover:bg-[#09367d]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Simpan ke Daftar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDroppedPin(null)}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border-soft bg-white px-3 text-xs font-semibold text-ink hover:bg-canvas"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : null}

            {/* Active Destination Detail */}
            {activeDest ? (
              <article className="tw-card overflow-hidden rounded-[22px]">
                <div className="relative h-44 w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeDest.imageUrl}
                    alt={activeDest.name}
                    width={520}
                    height={320}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/88 via-navy/25 to-transparent" />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
                    {activeDest.category}
                  </span>
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h2 className="font-display text-lg font-bold leading-snug">
                      {activeDest.name}
                    </h2>
                    <p className="text-[11px] text-subtle">
                      {city.name}, {city.province}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {activeDest.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-canvas p-2.5">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                        <Ticket className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                        Tiket
                      </p>
                      <p className="mt-0.5 font-display text-sm font-bold text-ink">
                        {formatRupiah(activeDest.ticketPricePerPax)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-2.5">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                        <Clock className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
                        Durasi
                      </p>
                      <p className="mt-0.5 font-display text-sm font-bold text-ink">
                        {activeDest.recommendedDurationHours} Jam
                      </p>
                    </div>
                  </div>

                  {activeDest.optionalRental ? (
                    <div className="flex items-start gap-2 rounded-xl border border-border-strong bg-subtle/60 p-2.5 text-[11px]">
                      <Car className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" aria-hidden="true" />
                      <p className="text-ink-muted">
                        <strong className="text-brand-dark">
                          Opsional {activeDest.optionalRental.label}:
                        </strong>{" "}
                        {formatRupiah(activeDest.optionalRental.pricePerUnit)} /{" "}
                        {activeDest.optionalRental.unitLabel}
                      </p>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleUseForTrip}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-dark px-4 text-xs font-bold text-white transition-colors hover:bg-[#09367d]"
                  >
                    Jadikan {city.name} Tujuan Trip
                  </button>
                </div>
              </article>
            ) : null}

            {/* Spot List */}
            <div className="tw-card rounded-[22px] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                  Daftar Spot ({filteredDestinations.length})
                </p>
                {category !== "Semua" ? (
                  <button
                    type="button"
                    onClick={() => setCategory("Semua")}
                    className="text-[11px] font-bold text-brand-text hover:underline"
                  >
                    Reset Filter
                  </button>
                ) : null}
              </div>
              <ul className="tw-scroll-thin mt-2.5 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {filteredDestinations.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedDestId(d.id)}
                      className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-xs transition-colors ${
                        activeDest?.id === d.id
                          ? "bg-subtle font-bold text-brand-dark"
                          : "bg-canvas font-medium text-ink hover:bg-subtle/60"
                      }`}
                    >
                      <span className="truncate">{d.name}</span>
                      <span className="shrink-0 font-bold">
                        {formatRupiah(d.ticketPricePerPax)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

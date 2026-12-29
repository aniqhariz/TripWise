"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Building2, Hotel, Search, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type {
  CityItem,
  CustomHotelPreference,
  HotelItem,
} from "@/types/trip";

interface RemoteGeoResult {
  id: string;
  name: string;
  displayName: string;
  province: string;
}

interface HotelOption {
  kind: "auto" | "listed" | "custom";
  key: string;
  title: string;
  subtitle: string;
  pricePerNight?: number;
  maxPricePerNight?: number;
  hotelId?: string;
  area?: string;
}

interface HotelSearchInputProps {
  id?: string;
  label?: string;
  city: CityItem;
  hotels: HotelItem[];
  memberCount: number;
  totalDays: number;
  selectedHotelId?: string;
  customHotel?: CustomHotelPreference;
  onSelectListed: (hotelId: string | undefined) => void;
  onSelectCustom: (hotel: CustomHotelPreference) => void;
}

export function HotelSearchInput({
  id,
  label,
  city,
  hotels,
  memberCount,
  totalDays,
  selectedHotelId,
  customHotel,
  onSelectListed,
  onSelectCustom,
}: HotelSearchInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-listbox`;

  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteGeoResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);

  const nights = Math.max(1, totalDays - 1);
  const roomsNeeded = Math.max(1, Math.ceil(Math.max(1, memberCount) / 2));

  const selectedHotel = useMemo(
    () =>
      selectedHotelId
        ? hotels.find((h) => h.id === selectedHotelId)
        : undefined,
    [hotels, selectedHotelId],
  );

  const avgCityNightPrice = useMemo(() => {
    if (hotels.length === 0) return 1_100_000;
    const sum = hotels.reduce((acc, h) => acc + h.pricePerRoomPerNight, 0);
    return Math.round(sum / hotels.length / 50_000) * 50_000;
  }, [hotels]);

  const valueLabel = customHotel?.name ?? selectedHotel?.name ?? "";
  const query = draftQuery ?? valueLabel;

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setDraftQuery(null);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced live OpenStreetMap hotel search via /api/geocode
  useEffect(() => {
    if (!open || draftQuery === null) return;
    const trimmed = draftQuery.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(`${trimmed} hotel ${city.name}`)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          setRemoteResults([]);
          return;
        }
        const json = (await res.json()) as { results?: RemoteGeoResult[] };
        setRemoteResults(Array.isArray(json.results) ? json.results : []);
      } catch {
        if (!controller.signal.aborted) {
          setRemoteResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draftQuery, open, city.name]);

  const options = useMemo<HotelOption[]>(() => {
    const q = query.trim().toLowerCase();
    const isFiltering = draftQuery !== null && q.length > 0;

    const autoOpt: HotelOption = {
      kind: "auto",
      key: "auto",
      title: "Otomatis sesuai fasilitas",
      subtitle: "Sistem memilih penginapan yang sesuai budget dan fasilitas",
    };

    const listedOpts: HotelOption[] = hotels
      .filter(
        (h) =>
          !isFiltering ||
          h.name.toLowerCase().includes(q) ||
          h.area.toLowerCase().includes(q),
      )
      .map((h) => {
        const roomPrices = h.rooms.map((r) => r.pricePerNight);
        const minP = Math.min(...roomPrices);
        const maxP = Math.max(...roomPrices);
        return {
          kind: "listed",
          key: h.id,
          hotelId: h.id,
          title: h.name,
          subtitle: `${h.area} · Total ${formatRupiah(minP * roomsNeeded * nights)} (${roomsNeeded} kmr × ${nights} mlm)`,
          pricePerNight: minP,
          maxPricePerNight: maxP,
          area: h.area,
        };
      });

    const seen = new Set(listedOpts.map((c) => c.title.toLowerCase()));
    const visibleRemote =
      draftQuery !== null && q.length >= 2 ? remoteResults : [];

    const remoteOpts: HotelOption[] = visibleRemote
      .filter((r) => !seen.has(r.name.toLowerCase()))
      .slice(0, 4)
      .map((r) => {
        seen.add(r.name.toLowerCase());
        const estArea = r.displayName.split(",")[1]?.trim() || city.name;
        return {
          kind: "custom",
          key: r.id,
          title: r.name,
          subtitle: `${estArea} · Total ${formatRupiah(avgCityNightPrice * roomsNeeded * nights)} (${roomsNeeded} kmr × ${nights} mlm)`,
          pricePerNight: avgCityNightPrice,
          area: estArea,
        };
      });

    const list: HotelOption[] = [
      ...(isFiltering ? [] : [autoOpt]),
      ...listedOpts,
      ...remoteOpts,
    ];

    if (
      isFiltering &&
      draftQuery !== null &&
      draftQuery.trim().length >= 2 &&
      !seen.has(draftQuery.trim().toLowerCase())
    ) {
      list.push({
        kind: "custom",
        key: "custom-manual",
        title: `Gunakan "${draftQuery.trim()}"`,
        subtitle: `Mulai ${formatRupiah(avgCityNightPrice)} / mlm (bisa diubah)`,
        pricePerNight: avgCityNightPrice,
        area: city.name,
      });
    }

    return list.slice(0, 8);
  }, [
    query,
    draftQuery,
    hotels,
    roomsNeeded,
    nights,
    remoteResults,
    city.name,
    avgCityNightPrice,
  ]);

  const handleChoose = (opt: HotelOption) => {
    setDraftQuery(null);
    setRemoteResults([]);
    setLoading(false);
    setOpen(false);
    setActiveIndex(-1);

    if (opt.kind === "auto") {
      onSelectListed(undefined);
    } else if (opt.kind === "listed" && opt.hotelId) {
      onSelectListed(opt.hotelId);
    } else {
      const cleanName =
        opt.key === "custom-manual"
          ? opt.title.replace(/^Gunakan\s+"|"$/g, "")
          : opt.title;
      onSelectCustom({
        name: cleanName,
        area: opt.area || city.name,
        pricePerNight: opt.pricePerNight ?? avgCityNightPrice,
      });
    }
  };

  return (
    <div className="space-y-2">
      <div ref={wrapRef} className="relative">
        {label ? (
          <label
            htmlFor={inputId}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink"
          >
            <Hotel className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
            {label}
          </label>
        ) : null}

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            onFocus={() => {
              setOpen(true);
              setActiveIndex(-1);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setDraftQuery(val);
              if (val.trim().length < 2) {
                setRemoteResults([]);
                setLoading(false);
              }
              setOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={(e) => {
              if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                setOpen(true);
                return;
              }
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(options.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && open && options.length > 0) {
                const target = options[activeIndex >= 0 ? activeIndex : 0];
                if (target) {
                  e.preventDefault();
                  handleChoose(target);
                }
              } else if (e.key === "Escape") {
                setOpen(false);
                setDraftQuery(null);
              }
            }}
            placeholder={`Otomatis / cari hotel di ${city.name}...`}
            className="min-h-12 w-full rounded-xl border border-border-soft bg-white pl-10 pr-9 text-sm font-medium text-ink placeholder:text-ink-muted/75 focus:border-brand-dark"
          />
          {query ? (
            <button
              type="button"
              aria-label="Hapus pilihan hotel"
              onClick={() => {
                setDraftQuery("");
                setRemoteResults([]);
                setLoading(false);
                onSelectListed(undefined);
                setOpen(true);
                setActiveIndex(-1);
              }}
              className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {open ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-[620] max-h-80 overflow-y-auto rounded-2xl border border-border-soft bg-white p-1.5 shadow-xl"
          >
            {loading ? (
              <li className="px-3 py-2 text-xs font-medium text-ink-muted">
                Mencari hotel...
              </li>
            ) : null}

            {options.map((opt, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li
                  key={opt.key}
                  role="option"
                  aria-selected={isActive}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleChoose(opt)}
                    className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? "bg-subtle text-brand-dark"
                        : "text-ink hover:bg-canvas"
                    }`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle/80 text-brand-dark">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {opt.title}
                      </span>
                      <span className="block truncate text-[11px] text-ink-muted">
                        {opt.subtitle}
                      </span>
                    </span>

                    {opt.pricePerNight ? (
                      <span className="shrink-0 text-right">
                        <span className="block font-bold text-brand-dark">
                          {formatRupiah(opt.pricePerNight)}
                        </span>
                        <span className="block text-[10px] text-ink-muted">
                          {opt.maxPricePerNight &&
                          opt.maxPricePerNight > opt.pricePerNight
                            ? "mulai / mlm"
                            : "/ mlm"}
                        </span>
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      {/* Price Summary for Selected Hotel */}
      {selectedHotel ? (
        <div className="rounded-xl border border-border-soft bg-canvas px-3 py-2 text-[11px]">
          <p className="font-bold text-ink">
            {selectedHotel.name}{" "}
            <span className="font-normal text-ink-muted">
              ({roomsNeeded} kmr × {nights} mlm)
            </span>
          </p>
          <p className="mt-0.5 text-ink-muted">
            {selectedHotel.rooms
              .map(
                (r) =>
                  `${r.roomType.replace(" Room", "")}: ${formatRupiah(r.pricePerNight)}/mlm`,
              )
              .join(" · ")}
          </p>
        </div>
      ) : null}

      {customHotel ? (
        <div className="space-y-1.5 rounded-xl border border-border-strong bg-subtle/45 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${inputId}-price`}
              className="font-bold text-brand-dark"
            >
              Harga / Malam (Rp)
            </label>
            <span className="font-bold text-ink">
              Total: {formatRupiah(customHotel.pricePerNight * roomsNeeded * nights)}
            </span>
          </div>
          <input
            id={`${inputId}-price`}
            type="number"
            min={150000}
            step={50000}
            value={customHotel.pricePerNight}
            onChange={(e) =>
              onSelectCustom({
                ...customHotel,
                pricePerNight: Math.max(150_000, Number(e.target.value) || 0),
              })
            }
            className="min-h-10 w-full rounded-lg border border-border-soft bg-white px-3 text-xs font-semibold text-ink focus:border-brand-dark"
          />
          <p className="text-[11px] text-ink-muted">
            Plan A memakai harga ini ({roomsNeeded} kmr × {nights} mlm).
            Superior/Deluxe menyesuaikan otomatis.
          </p>
        </div>
      ) : null}
    </div>
  );
}

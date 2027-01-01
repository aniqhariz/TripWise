"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import {
  buildDynamicCity,
  getCsvCities,
  getCsvDestinations,
  resolveAllCities,
  slugifyCityId,
} from "@/lib/dynamic-city";
import type { CityItem } from "@/types/trip";

export interface LocationSelection {
  city: CityItem;
  isLandmark?: boolean;
  landmarkName?: string;
  lat: number;
  lng: number;
  displayLabel: string;
}

interface RemoteGeoResult {
  id: string;
  name: string;
  displayName: string;
  province: string;
  country: string;
  lat: number;
  lng: number;
  type: string;
}

interface LocationSearchInputProps {
  id?: string;
  label?: string;
  placeholder?: string;
  valueLabel: string;
  onSelect: (selection: LocationSelection) => void;
  includeLandmarks?: boolean;
  compact?: boolean;
  className?: string;
}

export function LocationSearchInput({
  id,
  label,
  placeholder = "Cari kota atau destinasi (mis. Bandung, Bali, Malang, Lombok)...",
  valueLabel,
  onSelect,
  includeLandmarks = true,
  compact = false,
  className = "",
}: LocationSearchInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-listbox`;

  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteGeoResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);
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

  // Debounced live OpenStreetMap Nominatim search via /api/geocode
  useEffect(() => {
    if (!open || draftQuery === null) return;
    const trimmed = draftQuery.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(trimmed)}`,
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
  }, [draftQuery, open]);

  const options = useMemo<LocationSelection[]>(() => {
    const q = query.trim().toLowerCase();
    const allCities = resolveAllCities();
    const csvCities = getCsvCities();
    const csvDestinations = getCsvDestinations();

    const matchedCities: LocationSelection[] = allCities
      .filter((c) => {
        if (!q || draftQuery === null) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.province.toLowerCase().includes(q) ||
          c.shortCode.toLowerCase().includes(q)
        );
      })
      .map((c) => ({
        city: c,
        lat: c.centerLat,
        lng: c.centerLng,
        displayLabel: `${c.name}, ${c.province}`,
      }));

    const matchedLandmarks: LocationSelection[] =
      includeLandmarks && draftQuery !== null && q.length >= 2
        ? csvDestinations
            .filter(
              (d) =>
                d.name.toLowerCase().includes(q) ||
                d.shortName.toLowerCase().includes(q) ||
                d.category.toLowerCase().includes(q),
            )
            .slice(0, 4)
            .map((d) => {
              const parentCity =
                csvCities.find((c) => c.id === d.cityId) ?? csvCities[0];
              return {
                city: parentCity,
                isLandmark: true,
                landmarkName: d.name,
                lat: d.lat,
                lng: d.lng,
                displayLabel: `${d.name} (${parentCity.name})`,
              };
            })
        : [];

    const existingKeys = new Set([
      ...matchedCities.map((m) => m.city.name.toLowerCase()),
      ...matchedLandmarks.map((m) => (m.landmarkName || "").toLowerCase()),
    ]);

    const visibleRemote =
      draftQuery !== null && q.length >= 2 ? remoteResults : [];

    const mappedRemote: LocationSelection[] = visibleRemote
      .filter((r) => !existingKeys.has(r.name.toLowerCase()))
      .map((r) => {
        const dynamicCity = buildDynamicCity({
          id: slugifyCityId(r.name),
          name: r.name,
          province: r.province,
          lat: r.lat,
          lng: r.lng,
        });
        const shortSubtitle = r.displayName
          .split(",")
          .slice(1, 3)
          .join(",")
          .trim();
        return {
          city: dynamicCity,
          lat: r.lat,
          lng: r.lng,
          displayLabel: shortSubtitle ? `${r.name}, ${shortSubtitle}` : r.name,
        };
      });

    return [...matchedCities, ...matchedLandmarks, ...mappedRemote].slice(0, 8);
  }, [query, draftQuery, includeLandmarks, remoteResults]);

  const handleChoose = (item: LocationSelection) => {
    setDraftQuery(null);
    setRemoteResults([]);
    setLoading(false);
    setOpen(false);
    setActiveIndex(-1);
    onSelect(item);
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-xs font-bold text-ink">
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
          placeholder={placeholder}
          className={`w-full rounded-xl border border-border-soft bg-white pl-10 pr-9 text-sm font-medium text-ink placeholder:text-ink-muted/75 focus:border-brand-dark ${
            compact ? "min-h-11" : "min-h-12"
          }`}
        />
        {query ? (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => {
              setDraftQuery("");
              setRemoteResults([]);
              setLoading(false);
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
          className="tw-scroll-thin absolute left-0 right-0 top-[calc(100%+6px)] z-[600] max-h-72 overflow-y-auto rounded-2xl border border-border-soft bg-white p-1.5 shadow-xl"
        >
          {loading ? (
            <li className="px-3 py-2 text-xs font-medium text-ink-muted">
              Mencari lokasi di OpenStreetMap...
            </li>
          ) : null}

          {options.length === 0 && !loading ? (
            <li className="px-3 py-3 text-xs text-ink-muted">
              Lokasi tidak ditemukan. Coba ketik nama kota atau tempat lain.
            </li>
          ) : (
            options.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li
                  key={`${item.city.id}-${item.landmarkName || "city"}-${idx}`}
                  role="option"
                  aria-selected={isActive}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleChoose(item)}
                    className={`flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? "bg-subtle text-brand-dark"
                        : "text-ink hover:bg-canvas"
                    }`}
                  >
                    <MapPin
                      className={`h-3.5 w-3.5 shrink-0 ${
                        item.isLandmark ? "text-brand-mid" : "text-brand-dark"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {item.isLandmark ? item.landmarkName : item.city.name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-muted">
                        {item.displayLabel}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}

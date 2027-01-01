"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Car, MapPin, Plus, Search, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { slugifyCityId } from "@/lib/dynamic-city";
import type {
  CityItem,
  DestinationCategory,
  DestinationItem,
} from "@/types/trip";

interface RemoteGeoResult {
  id: string;
  name: string;
  displayName: string;
  province: string;
  lat: number;
  lng: number;
  type?: string;
}

interface SearchOption {
  kind: "existing" | "remote" | "manual";
  key: string;
  title: string;
  subtitle: string;
  pricePerPax: number;
  category: DestinationCategory;
  existing?: DestinationItem;
  remote?: RemoteGeoResult;
}

function inferCategoryAndPrice(
  name: string,
  type = "",
): { category: DestinationCategory; price: number } {
  const hay = `${name} ${type}`.toLowerCase();
  if (/pantai|beach|pulau|gili|teluk|tanjung|coast/.test(hay)) {
    return { category: "Pantai", price: 20_000 };
  }
  if (/museum|candi|pura|kraton|keraton|gedung|monumen|sejarah|heritage|temple/.test(hay)) {
    return { category: "Budaya", price: 25_000 };
  }
  if (/kopi|cafe|kafe|kuliner|resto|pasar|food|braga|malioboro|warung/.test(hay)) {
    return { category: "Kuliner", price: 35_000 };
  }
  if (/studio|zoo|park|taman|waterpark|farm|safari|rekreasi|theme|dunia|ancol|jatim/.test(hay)) {
    return { category: "Keluarga", price: 75_000 };
  }
  return { category: "Alam", price: 30_000 };
}

interface DestinationSearchInputProps {
  id?: string;
  city: CityItem;
  destinations: DestinationItem[];
  selectedIds: string[];
  onToggleId: (destId: string) => void;
  onAddCustomDestination: (dest: DestinationItem) => void;
}

export function DestinationSearchInput({
  id,
  city,
  destinations,
  selectedIds,
  onToggleId,
  onAddCustomDestination,
}: DestinationSearchInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-listbox`;

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteGeoResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced live OpenStreetMap search for tourist spots in the chosen city
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(`${trimmed} ${city.name}`)}`,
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
  }, [query, open, city.name]);

  const selectedDestinations = useMemo(
    () => destinations.filter((d) => selectedIds.includes(d.id)),
    [destinations, selectedIds],
  );

  const quickSuggestions = useMemo(
    () =>
      destinations.filter((d) => !selectedIds.includes(d.id)).slice(0, 4),
    [destinations, selectedIds],
  );

  const options = useMemo<SearchOption[]>(() => {
    const q = query.trim().toLowerCase();

    const existingOpts: SearchOption[] = destinations
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.shortName.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q),
      )
      .map((d) => ({
        kind: "existing",
        key: d.id,
        title: d.name,
        subtitle: `${d.category} · ${d.recommendedDurationHours} jam${selectedIds.includes(d.id) ? " · Sudah dipilih" : ""}`,
        pricePerPax: d.ticketPricePerPax,
        category: d.category,
        existing: d,
      }));

    const seen = new Set(existingOpts.map((item) => item.title.toLowerCase()));
    const visibleRemote = q.length >= 2 ? remoteResults : [];

    const remoteOpts: SearchOption[] = visibleRemote
      .filter((r) => !seen.has(r.name.toLowerCase()))
      .slice(0, 5)
      .map((r) => {
        seen.add(r.name.toLowerCase());
        const inferred = inferCategoryAndPrice(r.name, r.type);
        const area = r.displayName.split(",").slice(1, 3).join(",").trim();
        return {
          kind: "remote",
          key: r.id,
          title: r.name,
          subtitle: `${inferred.category}${area ? ` · ${area}` : ""}`,
          pricePerPax: inferred.price,
          category: inferred.category,
          remote: r,
        };
      });

    const list: SearchOption[] = [...existingOpts, ...remoteOpts];

    if (q.length >= 2 && !seen.has(q)) {
      const inferred = inferCategoryAndPrice(query.trim());
      list.push({
        kind: "manual",
        key: `manual-${slugifyCityId(query.trim())}`,
        title: `Tambah "${query.trim()}"`,
        subtitle: `${inferred.category} · Destinasi pilihan di ${city.name}`,
        pricePerPax: inferred.price,
        category: inferred.category,
      });
    }

    return list.slice(0, 8);
  }, [query, destinations, selectedIds, remoteResults, city.name]);

  const handleChoose = (opt: SearchOption) => {
    if (opt.kind === "existing" && opt.existing) {
      if (!selectedIds.includes(opt.existing.id)) {
        onToggleId(opt.existing.id);
      }
    } else if (opt.kind === "remote" && opt.remote) {
      const r = opt.remote;
      const inferred = inferCategoryAndPrice(r.name, r.type);
      const destId = `${city.id}-${slugifyCityId(r.name)}`;
      const existingMatch = destinations.find((d) => d.id === destId);
      if (existingMatch) {
        if (!selectedIds.includes(existingMatch.id)) {
          onToggleId(existingMatch.id);
        }
      } else {
        const newDest: DestinationItem = {
          id: destId,
          cityId: city.id,
          name: r.name,
          shortName: r.name.length > 22 ? `${r.name.slice(0, 20)}...` : r.name,
          category: inferred.category,
          ticketPricePerPax: inferred.price,
          recommendedDurationHours: 2,
          description: `Lokasi wisata ${r.name} di sekitar ${city.name}.`,
          imageUrl: city.heroImage,
          mapX: 50,
          mapY: 50,
          lat: Number.isFinite(r.lat) ? r.lat : city.centerLat,
          lng: Number.isFinite(r.lng) ? r.lng : city.centerLng,
        };
        onAddCustomDestination(newDest);
      }
    } else if (opt.kind === "manual") {
      const cleanName = query.trim();
      if (cleanName.length < 2) return;
      const inferred = inferCategoryAndPrice(cleanName);
      const destId = `${city.id}-${slugifyCityId(cleanName)}-${Date.now().toString().slice(-4)}`;
      const newDest: DestinationItem = {
        id: destId,
        cityId: city.id,
        name: cleanName,
        shortName: cleanName.length > 22 ? `${cleanName.slice(0, 20)}...` : cleanName,
        category: inferred.category,
        ticketPricePerPax: inferred.price,
        recommendedDurationHours: 2,
        description: `Destinasi pilihan pengguna di ${city.name}.`,
        imageUrl: city.heroImage,
        mapX: 50,
        mapY: 50,
        lat: city.centerLat + 0.015,
        lng: city.centerLng + 0.015,
      };
      onAddCustomDestination(newDest);
    }

    setQuery("");
    setRemoteResults([]);
    setLoading(false);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div className="space-y-3">
      <div ref={wrapRef} className="relative">
        <label
          htmlFor={inputId}
          className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink"
        >
          <MapPin className="h-3.5 w-3.5 text-brand-dark" aria-hidden="true" />
          Destinasi Wisata di {city.name}
        </label>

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
              setQuery(val);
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
              }
            }}
            placeholder={`Cari tempat wisata di ${city.name} (museum, pantai, kafe, taman)...`}
            className="min-h-12 w-full rounded-xl border border-border-soft bg-white pl-10 pr-9 text-sm font-medium text-ink placeholder:text-ink-muted/75 focus:border-brand-dark"
          />
          {query ? (
            <button
              type="button"
              aria-label="Hapus pencarian destinasi"
              onClick={() => {
                setQuery("");
                setRemoteResults([]);
                setLoading(false);
                setOpen(true);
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
            className="tw-scroll-thin absolute left-0 right-0 top-[calc(100%+6px)] z-[625] max-h-72 space-y-1 overflow-y-auto rounded-2xl border border-border-soft bg-white p-1.5 shadow-xl"
          >
            {loading ? (
              <li className="px-3 py-2 text-xs font-medium text-ink-muted">
                Mencari tempat wisata di sekitar {city.name}...
              </li>
            ) : null}

            {options.length === 0 && !loading ? (
              <li className="px-3 py-3 text-xs text-ink-muted">
                Ketik nama tempat wisata untuk mencari lebih banyak opsi.
              </li>
            ) : (
              options.map((opt, idx) => {
                const isActive = idx === activeIndex;
                const alreadyPicked =
                  opt.existing && selectedIds.includes(opt.existing.id);
                return (
                  <li key={opt.key} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleChoose(opt)}
                      className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? "bg-subtle text-brand-dark"
                          : "text-ink hover:bg-canvas"
                      }`}
                    >
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-subtle/80 text-brand-dark">
                        {alreadyPicked ? (
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">
                          {opt.title}
                        </span>
                        <span className="block truncate text-[11px] text-ink-muted">
                          {opt.subtitle}
                        </span>
                      </span>
                      <span className="shrink-0 font-bold text-brand-dark">
                        {formatRupiah(opt.pricePerPax)}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </div>

      {/* Selected Destinations as Removable Cards/Chips */}
      {selectedDestinations.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedDestinations.map((dest) => (
            <div
              key={dest.id}
              className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-xl border border-brand-strong bg-subtle/80 pl-3 pr-1.5 text-xs"
            >
              <div className="min-w-0 py-1">
                <p className="truncate font-bold text-brand-dark">
                  {dest.shortName}
                </p>
                <p className="flex items-center gap-1 text-[10.5px] text-ink-muted">
                  <span>{formatRupiah(dest.ticketPricePerPax)} / pax</span>
                  <span>· {dest.category}</span>
                  {dest.optionalRental ? (
                    <span className="inline-flex items-center gap-0.5 text-brand-text">
                      · <Car className="h-3 w-3" aria-hidden="true" /> sewa opsional
                    </span>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Hapus ${dest.name}`}
                onClick={() => onToggleId(dest.id)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-brand-dark transition-colors hover:bg-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-ink-muted">
          Belum ada destinasi dipilih. Cari lewat kolom di atas atau pilih saran
          cepat di bawah.
        </p>
      )}

      {/* Quick-add Suggestions */}
      {quickSuggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold text-ink-muted">
            Saran cepat:
          </span>
          {quickSuggestions.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => onToggleId(spot.id)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border-soft bg-canvas px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-brand-strong hover:bg-subtle hover:text-brand-dark"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {spot.shortName}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

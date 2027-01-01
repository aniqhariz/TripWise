"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";

interface RemoteGeoResult {
  id: string;
  name: string;
  displayName: string;
  province: string;
  country: string;
  lat: number;
  lng: number;
}

interface OriginOption {
  value: string;
  title: string;
  subtitle: string;
  lat?: number;
  lng?: number;
  isAll?: boolean;
}

interface OriginSearchInputProps {
  id?: string;
  label?: string;
  value: string;
  origins: string[];
  onChange: (origin: string, coords?: { lat: number; lng: number }) => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

export function OriginSearchInput({
  id,
  label,
  value,
  origins,
  onChange,
  placeholder = "Semua / cari kota asal (Bogor, Jakarta, Surabaya...)",
  compact = false,
  className = "",
}: OriginSearchInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-listbox`;

  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteGeoResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const query = draftQuery ?? value;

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

  const options = useMemo<OriginOption[]>(() => {
    const q = query.trim().toLowerCase();
    const isFiltering = draftQuery !== null && q.length > 0;

    const allOption: OriginOption = {
      value: "",
      title: "Semua Kota Asal / Otomatis",
      subtitle: "Pilih rute paling sesuai secara otomatis",
      isAll: true,
    };

    const primaryOptions: OriginOption[] = origins
      .filter((name) => !isFiltering || name.toLowerCase().includes(q))
      .map((name) => ({
        value: name,
        title: name,
        subtitle: "Kota asal keberangkatan",
      }));

    const seen = new Set(primaryOptions.map((item) => item.value.toLowerCase()));
    const visibleRemote =
      draftQuery !== null && q.length >= 2 ? remoteResults : [];

    const remoteOptions: OriginOption[] = visibleRemote
      .filter((r) => !seen.has(r.name.toLowerCase()))
      .map((r) => {
        seen.add(r.name.toLowerCase());
        const subtitle = r.displayName
          .split(",")
          .slice(1, 3)
          .join(",")
          .trim();
        return {
          value: r.name,
          title: r.name,
          subtitle: subtitle || r.country || "Indonesia",
          lat: Number.isFinite(r.lat) ? r.lat : undefined,
          lng: Number.isFinite(r.lng) ? r.lng : undefined,
        };
      });

    const list = [
      ...(isFiltering ? [] : [allOption]),
      ...primaryOptions,
      ...remoteOptions,
    ];

    if (isFiltering && list.length === 0 && draftQuery !== null) {
      return [
        {
          value: draftQuery.trim(),
          title: `Gunakan "${draftQuery.trim()}"`,
          subtitle: "Kota asal pilihan",
        },
        allOption,
      ];
    }

    return list.slice(0, 8);
  }, [query, draftQuery, origins, remoteResults]);

  const handleChoose = (item: OriginOption) => {
    setDraftQuery(null);
    setRemoteResults([]);
    setLoading(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange(
      item.value,
      typeof item.lat === "number" && typeof item.lng === "number"
        ? { lat: item.lat, lng: item.lng }
        : undefined,
    );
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
            aria-label="Hapus kota asal"
            onClick={() => {
              setDraftQuery("");
              setRemoteResults([]);
              setLoading(false);
              onChange("");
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
          className="tw-scroll-thin absolute left-0 right-0 top-[calc(100%+6px)] z-[610] max-h-72 overflow-y-auto rounded-2xl border border-border-soft bg-white p-1.5 shadow-xl"
        >
          {loading ? (
            <li className="px-3 py-2 text-xs font-medium text-ink-muted">
              Mencari kota asal...
            </li>
          ) : null}

          {options.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li
                key={`${item.value || "all"}-${idx}`}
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
                      item.isAll ? "text-ink-muted" : "text-brand-dark"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{item.title}</span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      {item.subtitle}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

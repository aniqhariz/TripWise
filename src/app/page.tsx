"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TripWiseLogo } from "@/components/AppShell";
import {
  LocationSearchInput,
  type LocationSelection,
} from "@/components/LocationSearchInput";
import { OriginSearchInput } from "@/components/OriginSearchInput";
import { useTripWise } from "@/context/TripWiseContext";
import { isCsvCity } from "@/lib/dynamic-city";
import type { CityItem } from "@/types/trip";

export default function LandingPage() {
  const router = useRouter();
  const { state, dataset, hydrated, savePendingSearch, registerCustomCity } =
    useTripWise();

  const [selectedCity, setSelectedCity] = useState<CityItem>(
    () => dataset.cities[0],
  );
  const [originCity, setOriginCity] = useState("");
  const [departureDate, setDepartureDate] = useState("2026-12-18");
  const [totalDays, setTotalDays] = useState(3);
  const [memberCount, setMemberCount] = useState(4);
  const [maxBudget, setMaxBudget] = useState(12_000_000);

  const handleSelectLocation = (selection: LocationSelection) => {
    setSelectedCity(selection.city);
    if (!isCsvCity(selection.city.id)) {
      registerCustomCity(selection.city);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCsvCity(selectedCity.id)) {
      registerCustomCity(selectedCity);
    }
    const payload = {
      originCity,
      cityId: selectedCity.id,
      departureDate,
      totalDays: Math.max(1, Math.min(14, Number(totalDays) || 1)),
      memberCount: Math.max(1, Math.min(20, Number(memberCount) || 1)),
      maxBudget: Math.max(200_000, Number(maxBudget) || 1_000_000),
    };
    savePendingSearch(payload);
    if (hydrated && state.user) {
      router.push("/trips");
    } else {
      router.push("/login");
    }
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-navy">
      {/* Full-bleed scenic hero backdrop */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={selectedCity.heroImage}
          alt={`Panorama kota ${selectedCity.name}`}
          width={1440}
          height={900}
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-navy/82 via-navy/58 to-brand-dark/55"
        />
      </div>

      {/* Minimal Pre-Login Header */}
      <header className="relative z-10 mx-auto flex max-w-[1320px] items-center justify-between px-4 py-5 md:px-8">
        <Link href="/" className="rounded-full" aria-label="TripWise Halaman Awal">
          <TripWiseLogo light />
        </Link>

        {hydrated && state.user ? (
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-bold text-brand-dark transition-colors hover:bg-subtle"
          >
            Buka Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="hidden min-h-11 items-center rounded-full border border-white/40 bg-white/15 px-5 text-sm font-bold text-white transition-colors hover:bg-white/25 md:inline-flex"
          >
            Masuk / Daftar
          </Link>
        )}
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-88px)] max-w-[1320px] grid-cols-1 content-center gap-5 px-4 pb-12 pt-2 md:px-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Mobile: Equal-width Login Card directly above the form */}
        {!state.user ? (
          <section className="rounded-[20px] border border-white/60 bg-white/95 p-4 md:hidden">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-bold text-ink">
                  Sudah punya akun?
                </p>
                <p className="text-xs text-ink-muted">
                  Masuk langsung ke Dashboard perjalanan.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-brand-dark px-5 text-xs font-bold text-white transition-colors hover:bg-[#09367d]"
              >
                Masuk
              </Link>
            </div>
          </section>
        ) : null}

        {/* Left Hero Narrative */}
        <section className="text-white lg:col-span-6">
          <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-tight sm:text-4xl lg:text-[48px]">
            Susun Rencana Perjalanan &amp; Split Bill dalam Satu Halaman.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-subtle sm:text-base">
            Pilih kota asal dan cari tujuan mana saja. Sistem menyusun
            perbandingan Plan A, B, dan C otomatis setelah kamu masuk.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-navy/50 px-3.5 py-1.5 text-xs font-medium text-subtle">
            {originCity ? `${originCity} ke ` : ""}
            {selectedCity.name}, {selectedCity.province}
          </p>
        </section>

        {/* Right Form Card with LIVE Destination Search Bar (no dropdown!) */}
        <section className="lg:col-span-6 lg:justify-self-end lg:w-full lg:max-w-[540px]">
          <div className="tw-glass-accent rounded-[24px] p-6 shadow-xl sm:p-8">
            <h2 className="font-display text-2xl font-bold text-ink">
              Mulai Isi Rencana Awal
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Cari destinasi bebas lewat kolom pencarian di bawah, lalu lanjut masuk
              atau buat profil.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <OriginSearchInput
                  id="init-origin"
                  label="Kota Asal (Transportasi)"
                  value={originCity}
                  origins={dataset.origins}
                  onChange={setOriginCity}
                  placeholder="Otomatis / cari kota asal..."
                />

                <LocationSearchInput
                  id="init-city-search"
                  label="Cari Kota / Destinasi Tujuan"
                  valueLabel={selectedCity.name}
                  placeholder="Ketik kota (Bandung, Bali, Malang...)"
                  onSelect={handleSelectLocation}
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="init-date"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    Tanggal Berangkat
                  </label>
                  <input
                    id="init-date"
                    name="departureDate"
                    type="date"
                    required
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3 text-sm font-medium text-ink focus:border-brand-dark"
                  />
                </div>

                <div>
                  <label
                    htmlFor="init-days"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    Total Hari
                  </label>
                  <input
                    id="init-days"
                    name="totalDays"
                    type="number"
                    min={1}
                    max={14}
                    required
                    inputMode="numeric"
                    value={totalDays}
                    onChange={(e) => setTotalDays(Number(e.target.value))}
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3.5 text-sm font-medium text-ink focus:border-brand-dark"
                  />
                </div>

                <div>
                  <label
                    htmlFor="init-members"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    Jumlah Anggota
                  </label>
                  <input
                    id="init-members"
                    name="memberCount"
                    type="number"
                    min={1}
                    max={20}
                    required
                    inputMode="numeric"
                    value={memberCount}
                    onChange={(e) => setMemberCount(Number(e.target.value))}
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3.5 text-sm font-medium text-ink focus:border-brand-dark"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="init-budget"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  Estimasi Batas Budget Total (Rp)
                </label>
                <input
                  id="init-budget"
                  name="maxBudget"
                  type="number"
                  min={200000}
                  step={50000}
                  required
                  inputMode="numeric"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  aria-describedby="budget-help"
                  className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-3.5 text-sm font-semibold text-ink focus:border-brand-dark"
                />
                <p id="budget-help" className="mt-1.5 text-xs text-ink-muted">
                  Rata-rata per orang:{" "}
                  <strong className="text-brand-dark">
                    Rp{" "}
                    {Math.round(
                      (Number(maxBudget) || 0) / Math.max(1, Number(memberCount) || 1),
                    ).toLocaleString("id-ID")}
                  </strong>
                </p>
              </div>

              <button
                type="submit"
                className="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white transition-colors hover:bg-[#09367d]"
              >
                Cari Opsi Paket (Login / Daftar)
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

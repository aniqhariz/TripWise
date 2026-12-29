"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  Compass,
  FileText,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { OriginSearchInput } from "@/components/OriginSearchInput";
import { useTripWise } from "@/context/TripWiseContext";
import { FACILITY_OPTIONS } from "@/data/mock-dataset";
import type { FacilityKey } from "@/types/trip";

const AVATAR_SWATCHES = [
  { color: "#0D47A1", label: "Biru Tua" },
  { color: "#1565C0", label: "Biru Sedang" },
  { color: "#0A1F3D", label: "Navy" },
  { color: "#0F7B4D", label: "Hijau Hutan" },
];

export default function ProfilePage() {
  const { hydrated, state } = useTripWise();
  return (
    <AppShell>{hydrated && state.user ? <ProfileContent /> : null}</AppShell>
  );
}

function ProfileContent() {
  const router = useRouter();
  const {
    state,
    dataset,
    updateProfile,
    logout,
    loadDemoTrip,
    resetAllData,
  } = useTripWise();

  const user = state.user!;
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio ?? "");
  const [avatarColor, setAvatarColor] = useState(user.avatarColor ?? "#0D47A1");
  const [defaultOriginCity, setDefaultOriginCity] = useState(
    user.defaultOriginCity ?? "",
  );
  const [defaultMemberCount, setDefaultMemberCount] = useState(
    user.defaultMemberCount ?? 4,
  );
  const [defaultBudget, setDefaultBudget] = useState(
    user.defaultBudget ?? 12_000_000,
  );
  const [defaultFacilities, setDefaultFacilities] = useState<FacilityKey[]>(
    user.defaultFacilities ?? ["amenities", "wifi", "ac"],
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2800);
  };

  const toggleDefaultFacility = (key: FacilityKey) => {
    setDefaultFacilities((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key],
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || user.displayName,
      username: username.trim().replace(/^@+/, "") || user.username,
      bio: bio.trim(),
      avatarColor,
      defaultOriginCity,
      defaultMemberCount: Math.max(1, Math.min(20, Number(defaultMemberCount) || 1)),
      defaultBudget: Math.max(200_000, Number(defaultBudget) || 1_000_000),
      defaultFacilities,
    });
    showNotice("Perubahan profil dan preferensi perjalanan tersimpan.");
  };

  const avatarInitial = (displayName || username || "A").slice(0, 1).toUpperCase();

  return (
    <>
      <div className="space-y-5 pb-8">
        <header>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-[26px]">
            Profil &amp; Preferensi Akun
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Atur identitas akun, warna avatar, preferensi awal perjalanan, dan sesi
            masuk kamu di sini.
          </p>
        </header>

        {savedNotice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#E8F8F0] px-4 py-3 text-xs font-bold text-[#0F7B4D]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {savedNotice}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Identity Summary Column */}
          <section className="space-y-4 lg:col-span-4">
            <div className="tw-card overflow-hidden rounded-[22px]">
              <div className="h-24 bg-gradient-to-r from-navy via-brand-dark to-[#1565C0]" />
              <div className="px-5 pb-5">
                <div className="-mt-11 flex items-end justify-between gap-3">
                  <div
                    style={{ backgroundColor: avatarColor }}
                    className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white font-display text-3xl font-bold text-white shadow-md"
                  >
                    {avatarInitial}
                  </div>
                </div>

                <h2 className="font-display mt-3 text-xl font-bold text-ink">
                  {user.displayName}
                </h2>
                <p className="text-sm font-medium text-ink-muted">@{user.username}</p>
                {user.email ? (
                  <p className="mt-0.5 truncate text-xs text-ink-muted">{user.email}</p>
                ) : null}
                {user.bio ? (
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                    {user.bio}
                  </p>
                ) : null}

                {/* Real State Counters */}
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border-soft pt-4 text-center">
                  <div className="rounded-xl bg-canvas py-2.5">
                    <Compass className="mx-auto h-4 w-4 text-brand-dark" aria-hidden="true" />
                    <p className="font-display mt-1 text-lg font-bold text-ink">
                      {state.activeTrip ? 1 : 0}
                    </p>
                    <p className="text-[10px] font-semibold text-ink-muted">Aktif</p>
                  </div>
                  <div className="rounded-xl bg-canvas py-2.5">
                    <FileText className="mx-auto h-4 w-4 text-brand-dark" aria-hidden="true" />
                    <p className="font-display mt-1 text-lg font-bold text-ink">
                      {state.drafts.length}
                    </p>
                    <p className="text-[10px] font-semibold text-ink-muted">Draft</p>
                  </div>
                  <div className="rounded-xl bg-canvas py-2.5">
                    <Archive className="mx-auto h-4 w-4 text-brand-dark" aria-hidden="true" />
                    <p className="font-display mt-1 text-lg font-bold text-ink">
                      {state.archivedTrips.length}
                    </p>
                    <p className="text-[10px] font-semibold text-ink-muted">Arsip</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 transition-colors hover:bg-red-100"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Keluar dari Akun
                </button>
              </div>
            </div>

            <div className="tw-card space-y-2.5 rounded-[22px] p-5">
              <h3 className="font-display text-sm font-bold text-ink">
                Kelola Data Prototipe
              </h3>
              <p className="text-xs leading-relaxed text-ink-muted">
                Seluruh rencana, draft, dan profil saat ini disimpan di penyimpanan
                lokal browser kamu.
              </p>
              <button
                type="button"
                onClick={() => {
                  loadDemoTrip();
                  router.push("/dashboard");
                }}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-subtle px-4 text-xs font-bold text-brand-dark hover:bg-brand-light/40"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Muat Data Contoh Bandung
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-soft bg-white px-4 text-xs font-semibold text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Semua Data Lokal
              </button>
            </div>
          </section>

          {/* Right Form Column */}
          <form
            onSubmit={handleSaveProfile}
            className="tw-card space-y-6 rounded-[22px] p-6 lg:col-span-8"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Identitas Profil
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Nama panggilan akan ditampilkan pada sapaan Dashboard kamu.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1.5 block text-xs font-bold text-ink">
                  Nama Panggilan
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                />
              </div>

              <div>
                <label htmlFor="prof-user" className="mb-1.5 block text-xs font-bold text-ink">
                  Username
                </label>
                <input
                  id="prof-user"
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-bio" className="mb-1.5 block text-xs font-bold text-ink">
                Catatan Gaya Traveling (Opsional)
              </label>
              <textarea
                id="prof-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Contoh: Suka wisata alam, kopi lokal, dan penginapan dekat pusat kota."
                className="w-full rounded-xl border border-border-soft bg-white px-4 py-3 text-sm text-ink focus:border-brand-dark"
              />
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-bold text-ink">
                Warna Avatar
              </legend>
              <div className="flex flex-wrap gap-2.5">
                {AVATAR_SWATCHES.map((sw) => {
                  const selected = avatarColor === sw.color;
                  return (
                    <button
                      key={sw.color}
                      type="button"
                      onClick={() => setAvatarColor(sw.color)}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-brand-dark bg-subtle text-brand-dark"
                          : "border-border-soft bg-white text-ink-muted hover:bg-canvas"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: sw.color }}
                        aria-hidden="true"
                      />
                      {sw.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="border-t border-border-soft pt-5">
              <h2 className="font-display text-lg font-bold text-ink">
                Preferensi Perjalanan Default
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Dipakai sebagai nilai awal saat kamu membuka rencana baru.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <OriginSearchInput
                  id="prof-origin"
                  label="Default Kota Asal"
                  value={defaultOriginCity}
                  origins={dataset.origins}
                  onChange={setDefaultOriginCity}
                  placeholder="Otomatis / cari kota asal..."
                />
                <div>
                  <label htmlFor="prof-members" className="mb-1.5 block text-xs font-bold text-ink">
                    Default Jumlah Anggota
                  </label>
                  <input
                    id="prof-members"
                    type="number"
                    min={1}
                    max={20}
                    value={defaultMemberCount}
                    onChange={(e) => setDefaultMemberCount(Number(e.target.value))}
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                  />
                </div>
                <div>
                  <label htmlFor="prof-budget" className="mb-1.5 block text-xs font-bold text-ink">
                    Default Batas Budget (Rp)
                  </label>
                  <input
                    id="prof-budget"
                    type="number"
                    min={200000}
                    step={50000}
                    value={defaultBudget}
                    onChange={(e) => setDefaultBudget(Number(e.target.value))}
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                  />
                </div>
              </div>

              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-bold text-ink">
                  Fasilitas Favorit
                </legend>
                <div className="flex flex-wrap gap-2">
                  {FACILITY_OPTIONS.map((opt) => {
                    const checked = defaultFacilities.includes(opt.key);
                    return (
                      <label
                        key={opt.key}
                        className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                          checked
                            ? "border-brand-dark bg-brand-dark text-white"
                            : "border-border-soft bg-white text-ink hover:bg-subtle"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDefaultFacility(opt.key)}
                          className="sr-only"
                        />
                        {checked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div className="flex justify-end border-t border-border-soft pt-5">
              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white transition-colors hover:bg-[#09367d]"
              >
                Simpan Perubahan Profil
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun?"
        description="Sesi akun saat ini akan ditutup dan kamu akan kembali ke halaman login. Data rencana lokal tetap tersimpan."
        confirmLabel="Ya, Keluar"
        variant="danger"
        onConfirm={() => {
          logout();
          router.push("/login");
        }}
        onClose={() => setLogoutOpen(false)}
      />

      <ConfirmDialog
        open={resetOpen}
        title="Reset Semua Data Lokal?"
        description="Seluruh trip aktif, draft, arsip, kota kustom, dan sesi akun akan dikembalikan ke awal."
        confirmLabel="Ya, Reset"
        variant="danger"
        onConfirm={() => {
          resetAllData();
          router.push("/");
        }}
        onClose={() => setResetOpen(false)}
      />
    </>
  );
}

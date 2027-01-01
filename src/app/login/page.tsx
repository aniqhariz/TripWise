"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Info } from "lucide-react";
import { TripWiseLogo } from "@/components/AppShell";
import { useTripWise } from "@/context/TripWiseContext";
import { resolveCity } from "@/lib/dynamic-city";
import { formatDateRangeId, formatRupiah } from "@/lib/format";

export default function LoginPage() {
  const router = useRouter();
  const { state, demoUsers, completeLogin, loadDemoTrip } = useTripWise();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pendingCity = state.pendingSearch
    ? resolveCity(state.pendingSearch.cityId)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === "register") {
      const dest = completeLogin({
        username: username.trim() || "traveler",
        displayName: displayName.trim() || undefined,
        email: email.trim() || undefined,
      });
      router.push(dest);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: {
          username: string;
          displayName: string;
          fullName: string;
          email: string;
        };
      };

      if (!res.ok || !json.ok || !json.user) {
        setErrorMsg(json.error || "Username atau password tidak sesuai.");
        return;
      }

      const destination = completeLogin({
        username: json.user.username,
        displayName: json.user.displayName,
        email: json.user.email,
      });
      router.push(destination);
    } catch {
      setErrorMsg("Gagal terhubung ke server validasi login.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = () => {
    const sample = demoUsers[0] ?? {
      fullName: "Hadi Kusumo",
      username: "HadiKS",
      email: "hadikusumo123123@gmail.com",
    };
    const dest = completeLogin({
      username: sample.username,
      displayName: sample.fullName.split(" ")[0] || sample.username,
      email: sample.email,
    });
    if (dest === "/dashboard") {
      loadDemoTrip();
      router.push("/dashboard");
    } else {
      router.push(dest);
    }
  };

  return (
    <div className="min-h-dvh bg-canvas px-4 py-5 md:px-8">
      <header className="mx-auto flex max-w-[1160px] items-center justify-between">
        <Link href="/" className="rounded-full" aria-label="Kembali ke halaman awal">
          <TripWiseLogo />
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-soft bg-white px-4 text-xs font-bold text-ink transition-colors hover:bg-subtle"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Halaman Awal
        </Link>
      </header>

      <main className="mx-auto mt-6 grid max-w-[1040px] grid-cols-1 gap-6 lg:mt-10 lg:grid-cols-12 lg:items-stretch">
        {/* Visual Side Card */}
        <section className="relative hidden overflow-hidden rounded-[22px] border border-border-soft bg-navy lg:col-span-5 lg:flex lg:flex-col lg:justify-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pendingCity?.heroImage ?? "/images/bandung.jpg"}
            alt={pendingCity ? `Destinasi ${pendingCity.name}` : "Gedung Sate Bandung"}
            width={520}
            height={620}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/92 via-navy/50 to-navy/20" />

          <div className="relative z-10 p-8 text-white">
            <h1 className="font-display text-2xl font-bold leading-snug">
              Kelola Rencana, Draft, dan Split Bill di Satu Akun.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-subtle">
              Masuk langsung membuka Dashboard perjalanan. Jika kamu datang dari form
              awal, sistem langsung mengarahkanmu ke Your Trips.
            </p>
          </div>
        </section>

        {/* Auth Form Card */}
        <section className="tw-card overflow-hidden rounded-[22px] lg:col-span-7">
          {/* Mobile & Tablet Scenic Strip */}
          <div className="relative h-28 w-full bg-navy lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pendingCity?.heroImage ?? "/images/bandung.jpg"}
              alt={pendingCity ? `Panorama ${pendingCity.name}` : "Gedung Sate Bandung"}
              width={640}
              height={224}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/35 to-transparent" />
            <p className="font-display absolute bottom-3 left-5 right-5 text-base font-bold text-white">
              Rencana, Draft &amp; Split Bill di Satu Akun
            </p>
          </div>

          <div className="p-6 sm:p-8">
          <div className="inline-flex rounded-lg border border-border-soft bg-canvas p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`min-h-10 rounded-md px-5 text-sm font-bold transition-colors ${
                mode === "login"
                  ? "bg-brand-dark text-white"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`min-h-10 rounded-md px-5 text-sm font-bold transition-colors ${
                mode === "register"
                  ? "bg-brand-dark text-white"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Buat Profil Baru
            </button>
          </div>

          <h2 className="font-display mt-5 text-2xl font-bold text-ink">
            {mode === "login" ? "Masuk ke TripWise" : "Pembuatan Profil TripWise"}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {mode === "login"
              ? "Masukkan username dan password untuk melanjutkan."
              : "Buat profil baru lokal untuk menyimpan rencana perjalanan."}
          </p>

          {errorMsg ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {errorMsg}
            </div>
          ) : null}

          {state.pendingSearch && pendingCity ? (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-border-strong bg-subtle/70 p-3.5 text-xs text-ink">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" aria-hidden="true" />
              <div>
                <p className="font-bold text-brand-dark">
                  Rencana awal tersimpan: {pendingCity.name}
                </p>
                <p className="mt-0.5 text-ink-muted">
                  {formatDateRangeId(
                    state.pendingSearch.departureDate,
                    state.pendingSearch.totalDays,
                  )}{" "}
                  · {state.pendingSearch.memberCount} anggota · Maks{" "}
                  {formatRupiah(state.pendingSearch.maxBudget)}. Setelah masuk kamu
                  langsung diarahkan ke <strong>Your Trips</strong>.
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="display-name"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    Nama Panggilan
                  </label>
                  <input
                    id="display-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Hadi"
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                  />
                </div>
                <div>
                  <label
                    htmlFor="register-email"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    Email (Opsional)
                  </label>
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    enterKeyHint="next"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                {mode === "login" ? "Username atau Email" : "Username"}
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  mode === "login" ? "Contoh: HadiKS" : "Masukkan username"
                }
                className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 text-sm text-ink focus:border-brand-dark"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={4}
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="min-h-12 w-full rounded-xl border border-border-soft bg-white px-4 pr-12 text-sm text-ink focus:border-brand-dark"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-dark px-6 text-sm font-bold text-white transition-colors hover:bg-[#09367d] disabled:opacity-65"
            >
              {submitting
                ? "Memvalidasi..."
                : mode === "login"
                  ? "Masuk"
                  : "Buat Profil & Lanjutkan"}
            </button>
          </form>

          {mode === "login" && demoUsers.length > 0 ? (
            <div className="mt-4 rounded-xl border border-border-soft bg-canvas p-3">
              <p className="text-[11px] font-bold text-ink">
                Akun tersedia (isi password atau klik masuk cepat):
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {demoUsers.map((u) => (
                  <button
                    key={u.username}
                    type="button"
                    onClick={() => {
                      setUsername(u.username);
                      setErrorMsg(null);
                    }}
                    className="min-h-9 rounded-lg border border-border-soft bg-white px-3 text-[11px] font-semibold text-brand-dark hover:bg-subtle md:min-h-8"
                  >
                    {u.username}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5 border-t border-border-soft pt-5">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border-strong bg-subtle/60 px-4 text-xs font-bold text-brand-dark transition-colors hover:bg-subtle"
            >
              {state.pendingSearch
                ? "Masuk Cepat & Lanjutkan Rencana Awal"
                : `Masuk Cepat Demo (${demoUsers[0]?.username || "HadiKS"})`}
            </button>
            <p className="mt-2 text-center text-[11px] text-ink-muted">
              Validasi login dijalankan di server (`/api/auth/login`). Password
              tidak dikirim ke browser.
            </p>
          </div>
          </div>
        </section>
      </main>
    </div>
  );
}

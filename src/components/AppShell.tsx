"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  Bell,
  Compass,
  LayoutGrid,
  MapPin,
} from "lucide-react";
import { useTripWise } from "@/context/TripWiseContext";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/trips", label: "Your Trips", icon: MapPin },
  { href: "/archive", label: "Archive", icon: Archive },
];

export function TripWiseLogo({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border ${
          light
            ? "border-white/40 bg-white/15 text-white"
            : "border-border-soft bg-subtle text-brand-dark"
        }`}
      >
        <Compass className="h-[18px] w-[18px]" aria-hidden={true} />
      </span>
      {!compact ? (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            light ? "text-white" : "text-ink"
          }`}
        >
          TripWise
        </span>
      ) : null}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, hydrated } = useTripWise();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hydrated && !state.user) {
      router.replace("/login");
    }
  }, [hydrated, state.user, router]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!hydrated || !state.user) {
    return (
      <div className="min-h-dvh bg-canvas px-4 py-4 md:px-6">
        <div className="mx-auto max-w-[1392px] space-y-5" aria-hidden="true">
          <div className="flex items-center justify-between gap-4 border-b border-border-soft/60 pb-3">
            <div className="h-9 w-32 rounded-full bg-subtle" />
            <div className="hidden h-10 w-80 rounded-full bg-white border border-border-soft md:block" />
            <div className="h-10 w-10 rounded-full bg-subtle" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-64 rounded-[20px] border border-border-soft bg-white lg:col-span-4" />
            <div className="h-64 rounded-[20px] border border-border-soft bg-white lg:col-span-5" />
            <div className="h-64 rounded-[20px] border border-border-soft bg-white lg:col-span-3" />
          </div>
          <p className="text-center text-xs font-medium text-ink-muted">
            Menyiapkan ruang perjalanan TripWise...
          </p>
        </div>
      </div>
    );
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const onProfilePage = isActive("/profile");
  const avatarInitial = (state.user.displayName || state.user.username || "A")
    .slice(0, 1)
    .toUpperCase();
  const avatarBg = state.user.avatarColor || "#0D47A1";

  const hasNotification = state.drafts.length > 0;
  const notifications = [
    state.activeTrip
      ? `Trip aktif (Plan ${state.activeTrip.activePlanCode}) siap dikelola di Dashboard.`
      : "Belum ada trip aktif. Cari kota atau buat rencana di Your Trips.",
    state.drafts.length > 0
      ? `Ada ${state.drafts.length} draft rencana belum selesai di Your Trips.`
      : "Gunakan kolom pencarian di Discover untuk menjelajahi kota mana saja.",
  ];

  return (
    <div className="min-h-dvh pb-28 md:pb-8">
      {/* Desktop Top Header: Logo | Centered Pill Nav | Bell + Clean Avatar Link */}
      <header className="sticky top-0 z-30 hidden border-b border-border-soft/60 bg-canvas/95 md:block">
        <div className="mx-auto flex max-w-[1392px] items-center justify-between gap-4 px-6 py-3">
          <Link
            href="/dashboard"
            className="shrink-0 rounded-full focus-visible:outline-offset-4"
            aria-label="TripWise Dashboard"
          >
            <TripWiseLogo />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 rounded-full border border-border-soft bg-white p-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-brand-dark text-white"
                      : "text-ink-muted hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {active ? (
                    <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                  ) : null}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div ref={notifRef} className="relative flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-expanded={notifOpen}
              aria-label="Notifikasi"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-white text-ink transition-colors hover:bg-subtle"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {hasNotification ? (
                <span
                  aria-label="Ada draft tersimpan"
                  className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-dark"
                />
              ) : null}
            </button>

            <Link
              href="/profile"
              aria-label="Halaman Profil"
              aria-current={onProfilePage ? "page" : undefined}
              style={{ backgroundColor: avatarBg }}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-bold text-white transition-transform hover:scale-105 ${
                onProfilePage ? "ring-2 ring-brand-light ring-offset-2 ring-offset-canvas" : ""
              }`}
            >
              {avatarInitial}
            </Link>

            {notifOpen ? (
              <div className="absolute right-0 top-13 w-72 rounded-xl border border-border-soft bg-white p-3.5 shadow-lg">
                <p className="font-display text-sm font-bold text-ink">
                  Notifikasi
                </p>
                <ul className="mt-2 space-y-2">
                  {notifications.map((note, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg bg-canvas px-3 py-2 text-xs leading-relaxed text-ink-muted"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Clean Mobile Top Header: Logo | Avatar link to /profile */}
      <header className="sticky top-0 z-30 border-b border-border-soft/70 bg-canvas/95 md:hidden">
        <div className="mx-auto flex max-w-[1392px] items-center justify-between gap-3 px-4 py-2.5">
          <Link
            href="/dashboard"
            className="shrink-0 rounded-full"
            aria-label="TripWise Dashboard"
          >
            <TripWiseLogo />
          </Link>

          <Link
            href="/profile"
            aria-label="Buka halaman profil"
            aria-current={onProfilePage ? "page" : undefined}
            style={{ backgroundColor: avatarBg }}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-bold text-white ${
              onProfilePage ? "ring-2 ring-brand-light ring-offset-2 ring-offset-canvas" : ""
            }`}
          >
            {avatarInitial}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1392px] px-4 pt-3 md:px-6 md:pt-4">
        {children}
      </main>

      {/* Mobile Floating Glass Dock */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-4 bottom-4 z-40 md:hidden"
      >
        <div className="tw-dock-dark mx-auto flex max-w-[360px] items-center justify-between rounded-full p-2 shadow-lg">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full transition-colors ${
                  active
                    ? "bg-brand-light px-5 font-bold text-navy"
                    : "w-[46px] text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden={true} />
                {active ? (
                  <span className="text-xs font-bold tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

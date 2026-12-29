"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  resolveCity,
  syncBaseDataset,
  syncDynamicRegistry,
} from "@/lib/dynamic-city";
import {
  createDemoCsvTrip,
  createInitialSplitBill,
  createSampleArchivedTrip,
  recalculatePlan,
} from "@/lib/trip-generator";
import type {
  CityItem,
  DatasetBundle,
  DestinationItem,
  GeneratedPlan,
  InitialSearchInput,
  PublicDemoUser,
  SplitBillState,
  TripDraft,
  TripSearchParams,
  TripWiseState,
  UserProfile,
} from "@/types/trip";

const STORAGE_KEY = "tripwise_web_state_v2";

function buildDefaultState(): TripWiseState {
  return {
    user: null,
    pendingSearch: null,
    customCities: [],
    customDestinations: [],
    drafts: [],
    currentPlanning: null,
    activeTrip: null,
    archivedTrips: [createSampleArchivedTrip()],
    activeDraftId: null,
  };
}

const emptySubscribe = () => () => {};
const stateListeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: TripWiseState | null = null;

function subscribeState(onStoreChange: () => void) {
  stateListeners.add(onStoreChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = null;
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    stateListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getFallbackSnapshot(): TripWiseState {
  if (!cachedSnapshot) cachedSnapshot = buildDefaultState();
  return cachedSnapshot;
}

function readStateSnapshot(): TripWiseState {
  if (typeof window === "undefined") return getFallbackSnapshot();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw && cachedSnapshot) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = buildDefaultState();
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<TripWiseState>;
    const defaults = buildDefaultState();
    cachedSnapshot = {
      ...defaults,
      ...parsed,
      customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
      customDestinations: Array.isArray(parsed.customDestinations)
        ? parsed.customDestinations
        : [],
      archivedTrips: Array.isArray(parsed.archivedTrips)
        ? parsed.archivedTrips
        : defaults.archivedTrips,
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
    };
    syncDynamicRegistry(
      cachedSnapshot.customCities,
      cachedSnapshot.customDestinations,
    );
    return cachedSnapshot;
  } catch {
    return getFallbackSnapshot();
  }
}

function writeStateSnapshot(next: TripWiseState) {
  syncDynamicRegistry(next.customCities, next.customDestinations);
  const raw = JSON.stringify(next);
  cachedRaw = raw;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore quota or storage restrictions
  }
  stateListeners.forEach((listener) => listener());
}

function setState(updater: (prev: TripWiseState) => TripWiseState) {
  const current = readStateSnapshot();
  const next = updater(current);
  writeStateSnapshot(next);
}

interface LoginPayload {
  username: string;
  displayName?: string;
  email?: string;
}

interface TripWiseContextValue {
  state: TripWiseState;
  dataset: DatasetBundle;
  demoUsers: PublicDemoUser[];
  hydrated: boolean;
  savePendingSearch: (input: InitialSearchInput) => void;
  clearPendingSearch: () => void;
  completeLogin: (payload: LoginPayload) => "/trips" | "/dashboard";
  updateProfile: (patch: Partial<UserProfile>) => void;
  logout: () => void;
  registerCustomCity: (city: CityItem) => void;
  addCustomDestination: (dest: DestinationItem) => void;
  setCurrentPlanning: (params: TripSearchParams | null) => void;
  saveDraft: (params: TripSearchParams, label?: string) => TripDraft;
  loadDraft: (draftId: string) => TripSearchParams | null;
  deleteDraft: (draftId: string) => void;
  confirmActiveTrip: (
    params: TripSearchParams,
    plans: GeneratedPlan[],
    chosenCode: "A" | "B" | "C",
    splitBill?: SplitBillState,
  ) => void;
  switchActivePlan: (code: "A" | "B" | "C") => void;
  updateActivePlanRentals: (
    planCode: "A" | "B" | "C",
    rentalDestinationIds: string[],
  ) => void;
  updateSplitBill: (splitBill: SplitBillState) => void;
  archiveActiveTrip: () => void;
  duplicateArchivedTrip: (tripId: string) => TripSearchParams | null;
  deleteArchivedTrip: (tripId: string) => void;
  loadDemoTrip: () => void;
  prefillCityForTrip: (cityId: string, destinationId?: string) => void;
  resetAllData: () => void;
}

const TripWiseContext = createContext<TripWiseContextValue | null>(null);

const SERVER_EMPTY_STATE: TripWiseState = {
  user: null,
  pendingSearch: null,
  customCities: [],
  customDestinations: [],
  drafts: [],
  currentPlanning: null,
  activeTrip: null,
  archivedTrips: [],
  activeDraftId: null,
};

export function TripWiseProvider({
  children,
  initialDataset,
  demoUsers,
}: {
  children: React.ReactNode;
  initialDataset: DatasetBundle;
  demoUsers: PublicDemoUser[];
}) {
  // Synchronously populate module dataset registry before children read it
  syncBaseDataset(initialDataset);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const state = useSyncExternalStore(
    subscribeState,
    readStateSnapshot,
    () => SERVER_EMPTY_STATE,
  );

  const savePendingSearch = useCallback((input: InitialSearchInput) => {
    setState((prev) => ({
      ...prev,
      pendingSearch: input,
    }));
  }, []);

  const clearPendingSearch = useCallback(() => {
    setState((prev) => ({ ...prev, pendingSearch: null }));
  }, []);

  const completeLogin = useCallback(
    (payload: LoginPayload): "/trips" | "/dashboard" => {
      const cleanUser = payload.username.trim().replace(/^@+/, "") || "HadiKS";
      const cleanName =
        payload.displayName?.trim() ||
        cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1);

      const user: UserProfile = {
        username: cleanUser,
        displayName: cleanName,
        email: payload.email,
        createdAt: new Date().toISOString(),
      };

      let target: "/trips" | "/dashboard" = "/dashboard";

      setState((prev) => {
        if (prev.pendingSearch) {
          target = "/trips";
          const draftParams: TripSearchParams = {
            ...prev.pendingSearch,
            selectedDestinationIds: [],
            requiredFacilities: ["amenities", "wifi", "ac"],
          };
          return {
            ...prev,
            user,
            currentPlanning: draftParams,
            pendingSearch: null,
          };
        }
        return {
          ...prev,
          user,
        };
      });

      return target;
    },
    [],
  );

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      if (!prev.user) return prev;
      return {
        ...prev,
        user: {
          ...prev.user,
          ...patch,
          username:
            (patch.username ?? prev.user.username)
              .trim()
              .replace(/^@+/, "") || prev.user.username,
          displayName:
            (patch.displayName ?? prev.user.displayName).trim() ||
            prev.user.displayName,
        },
      };
    });
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      user: null,
      pendingSearch: null,
    }));
  }, []);

  const registerCustomCity = useCallback((city: CityItem) => {
    setState((prev) => {
      const filtered = prev.customCities.filter((c) => c.id !== city.id);
      return {
        ...prev,
        customCities: [city, ...filtered],
      };
    });
  }, []);

  const addCustomDestination = useCallback((dest: DestinationItem) => {
    setState((prev) => {
      const filtered = prev.customDestinations.filter((d) => d.id !== dest.id);
      return {
        ...prev,
        customDestinations: [dest, ...filtered],
      };
    });
  }, []);

  const setCurrentPlanning = useCallback((params: TripSearchParams | null) => {
    setState((prev) => ({
      ...prev,
      currentPlanning: params,
      activeDraftId: params ? prev.activeDraftId : null,
    }));
  }, []);

  const saveDraft = useCallback(
    (params: TripSearchParams, label?: string): TripDraft => {
      const city = resolveCity(params.cityId);
      const id = `draft-${Date.now()}`;
      const newDraft: TripDraft = {
        id,
        updatedAt: new Date().toISOString(),
        params,
        label:
          label ||
          `Draft ${city.name} (${params.totalDays} Hari · ${params.memberCount} Org)`,
      };
      setState((prev) => {
        const filtered = prev.activeDraftId
          ? prev.drafts.filter((d) => d.id !== prev.activeDraftId)
          : prev.drafts;
        return {
          ...prev,
          drafts: [newDraft, ...filtered],
          activeDraftId: id,
          currentPlanning: params,
        };
      });
      return newDraft;
    },
    [],
  );

  const loadDraft = useCallback(
    (draftId: string): TripSearchParams | null => {
      const found = state.drafts.find((d) => d.id === draftId);
      if (!found) return null;
      setState((prev) => ({
        ...prev,
        currentPlanning: found.params,
        activeDraftId: found.id,
      }));
      return found.params;
    },
    [state.drafts],
  );

  const deleteDraft = useCallback((draftId: string) => {
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.filter((d) => d.id !== draftId),
      activeDraftId: prev.activeDraftId === draftId ? null : prev.activeDraftId,
    }));
  }, []);

  const confirmActiveTrip = useCallback(
    (
      params: TripSearchParams,
      plans: GeneratedPlan[],
      chosenCode: "A" | "B" | "C",
      splitBill?: SplitBillState,
    ) => {
      setState((prev) => {
        const record = {
          id: `trip-${Date.now()}`,
          createdAt: new Date().toISOString(),
          params,
          activePlanCode: chosenCode,
          plans,
          splitBill:
            splitBill ??
            createInitialSplitBill(
              params.memberCount,
              prev.user?.displayName || "Hadi",
            ),
        };
        const remainingDrafts = prev.activeDraftId
          ? prev.drafts.filter((d) => d.id !== prev.activeDraftId)
          : prev.drafts;
        return {
          ...prev,
          activeTrip: record,
          currentPlanning: null,
          activeDraftId: null,
          drafts: remainingDrafts,
        };
      });
    },
    [],
  );

  const switchActivePlan = useCallback((code: "A" | "B" | "C") => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      return {
        ...prev,
        activeTrip: {
          ...prev.activeTrip,
          activePlanCode: code,
        },
      };
    });
  }, []);

  const updateActivePlanRentals = useCallback(
    (planCode: "A" | "B" | "C", rentalDestinationIds: string[]) => {
      setState((prev) => {
        if (!prev.activeTrip) return prev;
        return {
          ...prev,
          activeTrip: {
            ...prev.activeTrip,
            plans: prev.activeTrip.plans.map((p) => {
              if (p.code !== planCode) return p;
              return recalculatePlan({
                ...p,
                selectedRentalDestinationIds: rentalDestinationIds,
              });
            }),
          },
        };
      });
    },
    [],
  );

  const updateSplitBill = useCallback((splitBill: SplitBillState) => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      return {
        ...prev,
        activeTrip: {
          ...prev.activeTrip,
          splitBill,
        },
      };
    });
  }, []);

  const archiveActiveTrip = useCallback(() => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      const archived = {
        ...prev.activeTrip,
        archivedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        activeTrip: null,
        archivedTrips: [archived, ...prev.archivedTrips],
      };
    });
  }, []);

  const duplicateArchivedTrip = useCallback(
    (tripId: string): TripSearchParams | null => {
      const target = state.archivedTrips.find((t) => t.id === tripId);
      if (!target) return null;
      const nextParams: TripSearchParams = {
        ...target.params,
        departureDate: "2027-01-16",
      };
      setState((prev) => ({
        ...prev,
        currentPlanning: nextParams,
        activeDraftId: null,
      }));
      return nextParams;
    },
    [state.archivedTrips],
  );

  const deleteArchivedTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      archivedTrips: prev.archivedTrips.filter((t) => t.id !== tripId),
    }));
  }, []);

  const loadDemoTrip = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeTrip: createDemoCsvTrip(prev.user?.displayName || "Hadi"),
    }));
  }, []);

  const prefillCityForTrip = useCallback(
    (cityId: string, destinationId?: string) => {
      setState((prev) => ({
        ...prev,
        currentPlanning: {
          originCity: prev.currentPlanning?.originCity || "Tangerang",
          cityId,
          departureDate: prev.currentPlanning?.departureDate || "2026-12-18",
          totalDays: prev.currentPlanning?.totalDays || 3,
          memberCount: prev.currentPlanning?.memberCount || 4,
          maxBudget: prev.currentPlanning?.maxBudget || 12_000_000,
          selectedDestinationIds: destinationId ? [destinationId] : [],
          requiredFacilities: prev.currentPlanning?.requiredFacilities || [
            "amenities",
            "wifi",
            "ac",
          ],
        },
        activeDraftId: null,
      }));
    },
    [],
  );

  const resetAllData = useCallback(() => {
    cachedRaw = null;
    cachedSnapshot = buildDefaultState();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    stateListeners.forEach((listener) => listener());
  }, []);

  const value = useMemo<TripWiseContextValue>(
    () => ({
      state,
      dataset: initialDataset,
      demoUsers,
      hydrated,
      savePendingSearch,
      clearPendingSearch,
      completeLogin,
      updateProfile,
      logout,
      registerCustomCity,
      addCustomDestination,
      setCurrentPlanning,
      saveDraft,
      loadDraft,
      deleteDraft,
      confirmActiveTrip,
      switchActivePlan,
      updateActivePlanRentals,
      updateSplitBill,
      archiveActiveTrip,
      duplicateArchivedTrip,
      deleteArchivedTrip,
      loadDemoTrip,
      prefillCityForTrip,
      resetAllData,
    }),
    [
      state,
      initialDataset,
      demoUsers,
      hydrated,
      savePendingSearch,
      clearPendingSearch,
      completeLogin,
      updateProfile,
      logout,
      registerCustomCity,
      addCustomDestination,
      setCurrentPlanning,
      saveDraft,
      loadDraft,
      deleteDraft,
      confirmActiveTrip,
      switchActivePlan,
      updateActivePlanRentals,
      updateSplitBill,
      archiveActiveTrip,
      duplicateArchivedTrip,
      deleteArchivedTrip,
      loadDemoTrip,
      prefillCityForTrip,
      resetAllData,
    ],
  );

  return (
    <TripWiseContext.Provider value={value}>
      {children}
    </TripWiseContext.Provider>
  );
}

export function useTripWise(): TripWiseContextValue {
  const ctx = useContext(TripWiseContext);
  if (!ctx) {
    throw new Error("useTripWise must be used inside TripWiseProvider");
  }
  return ctx;
}

import {
  buildCustomHotelItem,
  resolveCity,
  resolveDestinations,
  resolveHotels,
  resolveTransportOptions,
  resolveTransports,
} from "@/lib/dynamic-city";
import type {
  DailyExpensePoint,
  FacilityKey,
  GeneratedPlan,
  HotelItem,
  HotelRoomOption,
  PlanBreakdown,
  SavedTripRecord,
  SplitBillState,
  TimelineEntry,
  TransportItem,
  TripSearchParams,
} from "@/types/trip";

export function computeTransportCost(
  transport: TransportItem,
  memberCount: number,
): { units: number; total: number } {
  const safeMembers = Math.max(1, memberCount);
  if (transport.pricingUnit === "per_person") {
    return {
      units: safeMembers,
      total: transport.estimatedPrice * safeMembers,
    };
  }
  const units = Math.max(
    1,
    Math.ceil(safeMembers / Math.max(1, transport.capacityPerArmada)),
  );
  return {
    units,
    total: transport.estimatedPrice * units,
  };
}

function buildBreakdownForPlan(
  plan: Omit<GeneratedPlan, "breakdown" | "dailyExpenses" | "timeline">,
  mealCostPerPaxPerDay: number,
): PlanBreakdown {
  const hotelTotal =
    plan.selectedRoom.pricePerNight * plan.roomsNeeded * plan.nights;
  const transportTotal = computeTransportCost(
    plan.transport,
    plan.memberCount,
  ).total;
  const destinationsTotal = plan.destinations.reduce(
    (sum, dest) => sum + dest.ticketPricePerPax * plan.memberCount,
    0,
  );
  const rentalsTotal = plan.destinations.reduce((sum, dest) => {
    if (
      dest.optionalRental &&
      plan.selectedRentalDestinationIds.includes(dest.id)
    ) {
      const units = Math.max(
        1,
        Math.ceil(plan.memberCount / Math.max(1, dest.optionalRental.capacity)),
      );
      return sum + dest.optionalRental.pricePerUnit * units;
    }
    return sum;
  }, 0);
  const mealsTotal = mealCostPerPaxPerDay * plan.memberCount * plan.totalDays;
  const grandTotal =
    hotelTotal + transportTotal + destinationsTotal + rentalsTotal + mealsTotal;

  const div = Math.max(1, grandTotal);
  const hotelSharePct = Math.round((hotelTotal / div) * 100);
  const transportSharePct = Math.round((transportTotal / div) * 100);
  const wisataMakanSharePct = Math.max(0, 100 - hotelSharePct - transportSharePct);

  return {
    hotelTotal,
    transportTotal,
    destinationsTotal,
    rentalsTotal,
    mealsTotal,
    grandTotal,
    perPerson: Math.round(grandTotal / Math.max(1, plan.memberCount)),
    remainingBudget: plan.maxBudget - grandTotal,
    isWithinBudget: grandTotal <= plan.maxBudget,
    hotelSharePct,
    wisataMakanSharePct,
    transportSharePct,
  };
}

function buildDailyExpenses(
  grandTotal: number,
  totalDays: number,
): DailyExpensePoint[] {
  const days = Math.max(1, totalDays);
  if (days === 1) {
    return [{ day: 1, label: "Hari 1", amount: grandTotal }];
  }
  const weights: number[] = [];
  for (let i = 0; i < days; i++) {
    if (i === 0) weights.push(1.0);
    else if (i === days - 1) weights.push(0.8);
    else weights.push(1.22);
  }
  const sumW = weights.reduce((a, b) => a + b, 0);
  let allocated = 0;
  return weights.map((w, idx) => {
    const isLast = idx === weights.length - 1;
    const amount = isLast
      ? Math.max(0, grandTotal - allocated)
      : Math.round((grandTotal * w) / sumW / 10_000) * 10_000;
    allocated += amount;
    return { day: idx + 1, label: `Hari ${idx + 1}`, amount };
  });
}

function buildTimeline(
  cityId: string,
  totalDays: number,
  hotel: HotelItem,
  transport: TransportItem,
  destinations: { name: string; shortName: string }[],
): TimelineEntry[] {
  const city = resolveCity(cityId);
  const entries: TimelineEntry[] = [];
  const d0 = destinations[0];
  const d1 = destinations[1] ?? destinations[0];
  const d2 = destinations[2] ?? destinations[0];
  const shortHotel = hotel.name.replace(/^Hotel\s+/i, "");

  for (let day = 1; day <= Math.max(1, totalDays); day++) {
    if (day === 1) {
      entries.push({
        day,
        time: "08:30",
        title: `${transport.name} dari ${transport.originCity}`,
        location: transport.originCity,
        category: "transport",
      });
      if (d0) {
        entries.push({
          day,
          time: "13:00",
          title: `Wisata ${d0.name}`,
          location: d0.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "16:30",
        title: `Check-in ${shortHotel}`,
        location: hotel.area,
        category: "hotel",
      });
      entries.push({
        day,
        time: "19:30",
        title: city.culinarySpot,
        location: city.name,
        category: "kuliner",
      });
    } else if (day === totalDays) {
      entries.push({
        day,
        time: "08:00",
        title: "Check-out & Persiapan Pulang",
        location: shortHotel,
        category: "hotel",
      });
      if (d2) {
        entries.push({
          day,
          time: "10:00",
          title: `Oleh-oleh & ${d2.shortName}`,
          location: d2.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "14:00",
        title: `Kembali ke ${transport.originCity}`,
        location: city.defaultHubName,
        category: "transport",
      });
    } else {
      entries.push({
        day,
        time: "08:30",
        title: `Berangkat dari ${shortHotel}`,
        location: hotel.area,
        category: "transport",
      });
      if (d1) {
        entries.push({
          day,
          time: "10:00",
          title: `Eksplorasi ${d1.name}`,
          location: d1.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "15:30",
        title: `Waktu Bebas & Kopi Lokal`,
        location: city.name,
        category: "kuliner",
      });
      entries.push({
        day,
        time: "19:00",
        title: city.culinarySpot,
        location: city.name,
        category: "kuliner",
      });
    }
  }
  return entries;
}

function pickRoomByTier(
  hotel: HotelItem,
  desired: "Standard Room" | "Superior Room" | "Deluxe Room",
  requiredFacilities: FacilityKey[],
): HotelRoomOption {
  const needsBreakfast = requiredFacilities.includes("breakfast");
  const sorted = [...hotel.rooms].sort((a, b) => a.pricePerNight - b.pricePerNight);

  const exact = sorted.find((r) => r.roomType === desired);
  if (exact && (!needsBreakfast || exact.facilities.includes("breakfast"))) {
    return exact;
  }

  const withBreakfast = sorted.find((r) => r.facilities.includes("breakfast"));
  if (needsBreakfast && withBreakfast) return withBreakfast;

  if (desired === "Standard Room") return sorted[0];
  if (desired === "Deluxe Room") return sorted[sorted.length - 1];
  return sorted[Math.min(1, sorted.length - 1)];
}

export function recalculatePlan(plan: GeneratedPlan): GeneratedPlan {
  const city = resolveCity(plan.cityId);
  const breakdown = buildBreakdownForPlan(
    {
      id: plan.id,
      code: plan.code,
      title: plan.title,
      focusLabel: plan.focusLabel,
      summary: plan.summary,
      originCity: plan.originCity,
      cityId: plan.cityId,
      departureDate: plan.departureDate,
      totalDays: plan.totalDays,
      memberCount: plan.memberCount,
      maxBudget: plan.maxBudget,
      hotel: plan.hotel,
      selectedRoom: plan.selectedRoom,
      roomsNeeded: plan.roomsNeeded,
      nights: plan.nights,
      transport: plan.transport,
      transportUnits: plan.transportUnits,
      destinations: plan.destinations,
      selectedRentalDestinationIds: plan.selectedRentalDestinationIds,
      requiredFacilities: plan.requiredFacilities,
    },
    city.mealCostPerPaxPerDay,
  );

  return {
    ...plan,
    breakdown,
    dailyExpenses: buildDailyExpenses(breakdown.grandTotal, plan.totalDays),
    timeline: buildTimeline(
      plan.cityId,
      plan.totalDays,
      plan.hotel,
      plan.transport,
      plan.destinations,
    ),
  };
}

export function generateThreePlans(params: TripSearchParams): GeneratedPlan[] {
  const city = resolveCity(params.cityId);
  const cityDestinations = resolveDestinations(city.id);
  const cityHotels = resolveHotels(city.id);
  const allCityTransports = resolveTransports(city.id);
  const filteredByOrigin = resolveTransports(city.id, params.originCity);
  const allTransportChoices = resolveTransportOptions(
    city.id,
    params.originCity,
  );

  const safeMembers = Math.max(1, params.memberCount);
  const safeDays = Math.max(1, params.totalDays);
  const nights = Math.max(1, safeDays - 1);

  const selectedDests =
    params.selectedDestinationIds.length > 0
      ? cityDestinations.filter((d) =>
          params.selectedDestinationIds.includes(d.id),
        )
      : cityDestinations;

  // Sort hotels by starting room price
  const hotelsSorted = [...cityHotels].sort(
    (a, b) => a.pricePerRoomPerNight - b.pricePerRoomPerNight,
  );

  const hotelCustom = params.preferredCustomHotel?.name?.trim()
    ? buildCustomHotelItem(city, params.preferredCustomHotel)
    : undefined;
  const hotelPreferred =
    hotelCustom ??
    (params.preferredHotelId
      ? cityHotels.find((h) => h.id === params.preferredHotelId)
      : undefined);
  const hotelBudget = hotelsSorted[0];
  const hotelMid = hotelPreferred ?? hotelsSorted[0];
  const hotelPremium =
    hotelsSorted[hotelsSorted.length - 1] ?? hotelsSorted[0];

  // Sort transports by computed real group cost
  const sortTransByCost = (list: TransportItem[]) =>
    [...list].sort(
      (a, b) =>
        computeTransportCost(a, safeMembers).total -
        computeTransportCost(b, safeMembers).total,
    );

  const transByCostAll = sortTransByCost(allCityTransports);
  const transByCostOrigin = sortTransByCost(filteredByOrigin);

  const transportPreferred = params.preferredTransportId
    ? allTransportChoices.find((t) => t.id === params.preferredTransportId)
    : undefined;

  // Plan B always cheapest valid transport for chosen origin (or across origins)
  const transportBudget = transByCostOrigin[0] ?? transByCostAll[0];
  // Plan A prefers explicit selection, else origin match, else balanced mid
  const transportBalanced =
    transportPreferred ??
    transByCostOrigin[Math.min(1, transByCostOrigin.length - 1)] ??
    transByCostAll[Math.min(1, transByCostAll.length - 1)] ??
    transportBudget;
  // Plan C prefers highest-tier/fastest (e.g., Pesawat) when available
  const transportFastest =
    transByCostOrigin.find((t) => t.type === "pesawat") ??
    transByCostAll.find((t) => t.type === "pesawat") ??
    transByCostAll[transByCostAll.length - 1] ??
    transportBalanced;

  const planBDests = selectedDests.slice(0, Math.max(1, Math.min(2, selectedDests.length)));
  const planADests = selectedDests.length > 0 ? selectedDests : cityDestinations;
  const planCDests = cityDestinations;

  const planCRentals = planCDests
    .filter((d) => Boolean(d.optionalRental))
    .slice(0, 1)
    .map((d) => d.id);

  const configs: Array<{
    code: "A" | "B" | "C";
    title: string;
    focusLabel: string;
    summary: string;
    hotel: HotelItem;
    room: HotelRoomOption;
    transport: TransportItem;
    destinations: typeof cityDestinations;
    rentals: string[];
  }> = [
    {
      code: "A",
      title: "Plan A: Prioritas Penginapan",
      focusLabel: "Rekomendasi Seimbang",
      summary: `Kamar ${hotelMid.name} (${pickRoomByTier(hotelMid, "Superior Room", params.requiredFacilities).roomType}) dengan ${transportBalanced.name} dari ${transportBalanced.originCity}.`,
      hotel: hotelMid,
      room: pickRoomByTier(hotelMid, "Superior Room", params.requiredFacilities),
      transport: transportBalanced,
      destinations: planADests,
      rentals: [],
    },
    {
      code: "B",
      title: "Plan B: Prioritas Hemat",
      focusLabel: "Paling Ekonomis",
      summary: `Memilih ${pickRoomByTier(hotelBudget, "Standard Room", []).roomType} termurah dan ${transportBudget.name} dari ${transportBudget.originCity} untuk menekan total biaya.`,
      hotel: hotelBudget,
      room: pickRoomByTier(hotelBudget, "Standard Room", []),
      transport: transportBudget,
      destinations: planBDests,
      rentals: [],
    },
    {
      code: "C",
      title: "Plan C: Prioritas Eksplorasi",
      focusLabel: "Paling Lengkap",
      summary: `Kamar ${pickRoomByTier(hotelPremium, "Deluxe Room", ["breakfast"]).roomType}, ${transportFastest.name} dari ${transportFastest.originCity}, dan semua destinasi kota.`,
      hotel: hotelPremium,
      room: pickRoomByTier(hotelPremium, "Deluxe Room", ["breakfast"]),
      transport: transportFastest,
      destinations: planCDests,
      rentals: planCRentals,
    },
  ];

  return configs.map((cfg) => {
    const roomsNeeded = Math.max(
      1,
      Math.ceil(safeMembers / Math.max(1, cfg.hotel.guestsPerRoom)),
    );
    const transportCalc = computeTransportCost(cfg.transport, safeMembers);

    const basePlan: Omit<GeneratedPlan, "breakdown" | "dailyExpenses" | "timeline"> = {
      id: `${city.id}-${cfg.code.toLowerCase()}`,
      code: cfg.code,
      title: cfg.title,
      focusLabel: cfg.focusLabel,
      summary: cfg.summary,
      originCity: cfg.transport.originCity,
      cityId: city.id,
      departureDate: params.departureDate,
      totalDays: safeDays,
      memberCount: safeMembers,
      maxBudget: params.maxBudget,
      hotel: cfg.hotel,
      selectedRoom: cfg.room,
      roomsNeeded,
      nights,
      transport: cfg.transport,
      transportUnits: transportCalc.units,
      destinations: cfg.destinations,
      selectedRentalDestinationIds: cfg.rentals,
      requiredFacilities: params.requiredFacilities,
    };

    return recalculatePlan({
      ...basePlan,
      breakdown: {
        hotelTotal: 0,
        transportTotal: 0,
        destinationsTotal: 0,
        rentalsTotal: 0,
        mealsTotal: 0,
        grandTotal: 0,
        perPerson: 0,
        remainingBudget: 0,
        isWithinBudget: true,
        hotelSharePct: 0,
        wisataMakanSharePct: 0,
        transportSharePct: 0,
      },
      dailyExpenses: [],
      timeline: [],
    });
  });
}

export function createInitialSplitBill(
  memberCount: number,
  displayName?: string,
): SplitBillState {
  const safeCount = Math.max(1, Math.min(20, memberCount));
  const defaultNames = [
    displayName?.trim() || "Hadi",
    "Dinda",
    "Suhardi",
    "Burhan",
    "Ilham",
    "Citra",
    "Gita",
    "Raka",
  ];
  return {
    mode: "equal",
    members: Array.from({ length: safeCount }, (_, i) => ({
      id: `m-${i + 1}`,
      initials: `A${i + 1}`,
      name: defaultNames[i] ?? `Anggota ${i + 1}`,
      customAmount: null,
      paid: i === 0,
    })),
  };
}

/**
 * Default Demo Trip built strictly from the teammate's CSV dataset (Bandung).
 */
export function createDemoCsvTrip(displayName?: string): SavedTripRecord {
  const params: TripSearchParams = {
    originCity: "Tangerang",
    cityId: "bandung",
    departureDate: "2026-12-18",
    totalDays: 3,
    memberCount: 4,
    maxBudget: 12_000_000,
    selectedDestinationIds: [
      "bandung-trans-studio-bandung",
      "bandung-museum-gedung-sate",
    ],
    requiredFacilities: ["amenities", "wifi", "ac", "breakfast"],
  };

  const plans = generateThreePlans(params);

  return {
    id: "demo-csv-bandung-2026",
    createdAt: new Date().toISOString(),
    params,
    activePlanCode: "A",
    plans,
    splitBill: createInitialSplitBill(4, displayName || "Hadi"),
    isDemo: true,
  };
}

export function createSampleArchivedTrip(): SavedTripRecord {
  const params: TripSearchParams = {
    originCity: "Bogor",
    cityId: "malang",
    departureDate: "2026-10-10",
    totalDays: 2,
    memberCount: 4,
    maxBudget: 5_000_000,
    selectedDestinationIds: ["malang-museum-brawijaya", "malang-coban-rondo"],
    requiredFacilities: ["amenities", "wifi", "ac"],
  };
  const plans = generateThreePlans(params);
  return {
    id: "sample-archive-mlg",
    createdAt: "2026-10-01T08:00:00.000Z",
    archivedAt: "2026-10-12T18:00:00.000Z",
    params,
    activePlanCode: "B",
    plans,
    splitBill: {
      mode: "equal",
      members: [
        { id: "ab-1", initials: "A1", name: "Hadi", customAmount: null, paid: true },
        { id: "ab-2", initials: "A2", name: "Dinda", customAmount: null, paid: true },
        { id: "ab-3", initials: "A3", name: "Suhardi", customAmount: null, paid: true },
        { id: "ab-4", initials: "A4", name: "Burhan", customAmount: null, paid: true },
      ],
    },
    isDemo: true,
  };
}

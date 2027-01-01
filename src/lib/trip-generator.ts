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

export function getEligibleRooms(
  hotel: HotelItem,
  requiredFacilities: FacilityKey[],
): HotelRoomOption[] {
  const matched = hotel.rooms.filter((room) =>
    requiredFacilities.every((req) => room.facilities.includes(req)),
  );
  return [...matched].sort((a, b) => a.pricePerNight - b.pricePerNight);
}

function pickRoomByTier(
  hotel: HotelItem,
  desired: "Standard Room" | "Superior Room" | "Deluxe Room",
  requiredFacilities: FacilityKey[],
): HotelRoomOption {
  const eligible = getEligibleRooms(hotel, requiredFacilities);
  const pool =
    eligible.length > 0
      ? eligible
      : [...hotel.rooms].sort((a, b) => a.pricePerNight - b.pricePerNight);

  const exact = pool.find((r) => r.roomType === desired);
  if (exact) return exact;

  if (desired === "Standard Room") return pool[0];
  if (desired === "Deluxe Room") return pool[pool.length - 1];
  return pool[Math.min(1, pool.length - 1)];
}

export function recalculatePlan(plan: GeneratedPlan): GeneratedPlan {
  const city = resolveCity(plan.cityId);
  const effectiveMealRate =
    plan.mealRatePerPaxPerDay ?? city.mealCostPerPaxPerDay;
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
      mealRatePerPaxPerDay: effectiveMealRate,
    },
    effectiveMealRate,
  );

  return {
    ...plan,
    mealRatePerPaxPerDay: effectiveMealRate,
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
    params.originLat,
    params.originLng,
  );

  const safeMembers = Math.max(1, params.memberCount);
  const safeDays = Math.max(1, params.totalDays);
  const nights = Math.max(1, safeDays - 1);
  const paxDays = safeMembers * safeDays;

  const selectedDests =
    params.selectedDestinationIds.length > 0
      ? cityDestinations.filter((d) =>
          params.selectedDestinationIds.includes(d.id),
        )
      : cityDestinations;
  const activeDests = selectedDests.length > 0 ? selectedDests : cityDestinations;

  // Prefer hotels matching required facilities first
  const eligibleHotels = cityHotels.filter(
    (h) => getEligibleRooms(h, params.requiredFacilities).length > 0,
  );
  const hotelPool = eligibleHotels.length > 0 ? eligibleHotels : cityHotels;
  const hotelsSorted = [...hotelPool].sort((a, b) => {
    const aMin = getEligibleRooms(a, params.requiredFacilities)[0]?.pricePerNight ?? a.pricePerRoomPerNight;
    const bMin = getEligibleRooms(b, params.requiredFacilities)[0]?.pricePerNight ?? b.pricePerRoomPerNight;
    return aMin - bMin;
  });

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
  const hotelPremium = hotelsSorted[hotelsSorted.length - 1] ?? hotelsSorted[0];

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

  const makePlan = (cfg: {
    code: "A" | "B" | "C";
    title: string;
    focusLabel: string;
    summary: string;
    hotel: HotelItem;
    room: HotelRoomOption;
    transport: TransportItem;
    destinations: typeof cityDestinations;
    rentals: string[];
    mealRate?: number;
  }): GeneratedPlan => {
    const roomsNeeded = Math.max(
      1,
      Math.ceil(safeMembers / Math.max(1, cfg.hotel.guestsPerRoom)),
    );
    const transportCalc = computeTransportCost(cfg.transport, safeMembers);

    return recalculatePlan({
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
      mealRatePerPaxPerDay: cfg.mealRate ?? city.mealCostPerPaxPerDay,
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
  };

  // CASE 1: User picked a specific transport -> keep transport fixed across A/B/C
  // and keep total price spread strictly inside <= Rp 950.000 (ratusan ribu, max 1jt).
  if (transportPreferred) {
    const anchorRoom = pickRoomByTier(
      hotelMid,
      "Superior Room",
      params.requiredFacilities,
    );
    const baseMeal = city.mealCostPerPaxPerDay;

    // Plan A: Balanced anchor
    const planA = makePlan({
      code: "A",
      title: "Plan A: Prioritas Penginapan",
      focusLabel: "Rekomendasi Seimbang",
      summary: `${hotelMid.name} (${anchorRoom.roomType}) dengan ${transportPreferred.name} dari ${transportPreferred.originCity}.`,
      hotel: hotelMid,
      room: anchorRoom,
      transport: transportPreferred,
      destinations: activeDests,
      rentals: [],
      mealRate: baseMeal,
    });

    // Plan B: Hemat (~Rp 250rb - Rp 450rb lower than Plan A, all itemized)
    const hematDeltaTarget = Math.min(420_000, Math.max(180_000, Math.round(paxDays * 25_000)));
    const hematMealStep = Math.round(hematDeltaTarget / paxDays / 5_000) * 5_000;
    const hematMeal = Math.max(40_000, baseMeal - Math.max(15_000, hematMealStep));
    const hematDests =
      activeDests.length > 2
        ? activeDests.slice(0, activeDests.length - 1)
        : activeDests;
    let planB = makePlan({
      code: "B",
      title: "Plan B: Prioritas Hemat",
      focusLabel: "Paling Ekonomis",
      summary: `Paket hemat ${hotelMid.name} (${anchorRoom.roomType}) dengan alokasi makan efisien dan ${transportPreferred.name}.`,
      hotel: hotelMid,
      room: anchorRoom,
      transport: transportPreferred,
      destinations: hematDests,
      rentals: [],
      mealRate: hematMeal,
    });
    // Guarantee Plan B stays within Rp 480rb below Plan A
    if (planA.breakdown.grandTotal - planB.breakdown.grandTotal > 480_000) {
      planB = makePlan({
        code: "B",
        title: "Plan B: Prioritas Hemat",
        focusLabel: "Paling Ekonomis",
        summary: `Paket hemat ${hotelMid.name} (${anchorRoom.roomType}) dengan alokasi makan efisien dan ${transportPreferred.name}.`,
        hotel: hotelMid,
        room: anchorRoom,
        transport: transportPreferred,
        destinations: activeDests,
        rentals: [],
        mealRate: Math.max(50_000, baseMeal - Math.floor(380_000 / paxDays)),
      });
    }

    // Plan C: Eksplorasi (~Rp 300rb - Rp 470rb above Plan A, total C - B <= Rp 950rb)
    const maxAllowedC = planB.breakdown.grandTotal + 950_000;
    const extraDestCandidate = cityDestinations.find(
      (d) => !activeDests.some((a) => a.id === d.id),
    );
    const exploreDests =
      extraDestCandidate &&
      planA.breakdown.grandTotal + extraDestCandidate.ticketPricePerPax * safeMembers <=
        maxAllowedC
        ? [...activeDests, extraDestCandidate]
        : activeDests;

    const rentalCandidate = exploreDests.find((d) => {
      if (!d.optionalRental) return false;
      const units = Math.max(1, Math.ceil(safeMembers / d.optionalRental.capacity));
      return (
        planA.breakdown.grandTotal +
          d.optionalRental.pricePerUnit * units <=
        maxAllowedC
      );
    });
    const exploreRentals = rentalCandidate ? [rentalCandidate.id] : [];

    const exploreBase = makePlan({
      code: "C",
      title: "Plan C: Prioritas Eksplorasi",
      focusLabel: "Paling Lengkap",
      summary: `${hotelMid.name} (${anchorRoom.roomType}) dengan porsi kuliner/eksplorasi lebih leluasa dan ${transportPreferred.name}.`,
      hotel: hotelMid,
      room: anchorRoom,
      transport: transportPreferred,
      destinations: exploreDests,
      rentals: exploreRentals,
      mealRate: baseMeal,
    });

    const headroom = maxAllowedC - exploreBase.breakdown.grandTotal;
    const targetBoost = Math.min(headroom, 420_000);
    const exploreMeal =
      targetBoost > 40_000
        ? baseMeal + Math.floor(targetBoost / paxDays / 5_000) * 5_000
        : baseMeal;

    const planC = makePlan({
      code: "C",
      title: "Plan C: Prioritas Eksplorasi",
      focusLabel: "Paling Lengkap",
      summary: `${hotelMid.name} (${anchorRoom.roomType}) dengan agenda eksplorasi & kuliner lebih lengkap memakai ${transportPreferred.name}.`,
      hotel: hotelMid,
      room: anchorRoom,
      transport: transportPreferred,
      destinations: exploreDests,
      rentals: exploreRentals,
      mealRate: exploreMeal,
    });

    return [planA, planB, planC];
  }

  // CASE 2: Transport set to "Otomatis oleh sistem" -> free to compare across transports
  const transportBudget = transByCostOrigin[0] ?? transByCostAll[0];
  const transportBalanced =
    transByCostOrigin[Math.min(1, transByCostOrigin.length - 1)] ??
    transByCostAll[Math.min(1, transByCostAll.length - 1)] ??
    transportBudget;
  const transportFastest =
    transByCostOrigin.find((t) => t.type === "pesawat") ??
    transByCostAll.find((t) => t.type === "pesawat") ??
    transByCostAll[transByCostAll.length - 1] ??
    transportBalanced;

  const planBDests = activeDests.slice(0, Math.max(1, Math.min(2, activeDests.length)));
  const planCDests = cityDestinations;
  const planCRentals = planCDests
    .filter((d) => Boolean(d.optionalRental))
    .slice(0, 1)
    .map((d) => d.id);

  const roomA = pickRoomByTier(hotelMid, "Superior Room", params.requiredFacilities);
  const roomB = pickRoomByTier(hotelBudget, "Standard Room", params.requiredFacilities);
  const roomC = pickRoomByTier(hotelPremium, "Deluxe Room", params.requiredFacilities);

  return [
    makePlan({
      code: "A",
      title: "Plan A: Prioritas Penginapan",
      focusLabel: "Rekomendasi Seimbang",
      summary: `Kamar ${hotelMid.name} (${roomA.roomType}) dengan ${transportBalanced.name} dari ${transportBalanced.originCity}.`,
      hotel: hotelMid,
      room: roomA,
      transport: transportBalanced,
      destinations: activeDests,
      rentals: [],
    }),
    makePlan({
      code: "B",
      title: "Plan B: Prioritas Hemat",
      focusLabel: "Paling Ekonomis",
      summary: `Memilih ${roomB.roomType} ekonomis dan ${transportBudget.name} dari ${transportBudget.originCity} untuk menekan biaya.`,
      hotel: hotelBudget,
      room: roomB,
      transport: transportBudget,
      destinations: planBDests,
      rentals: [],
    }),
    makePlan({
      code: "C",
      title: "Plan C: Prioritas Eksplorasi",
      focusLabel: "Paling Lengkap",
      summary: `Kamar ${roomC.roomType}, ${transportFastest.name} dari ${transportFastest.originCity}, dan semua destinasi kota.`,
      hotel: hotelPremium,
      room: roomC,
      transport: transportFastest,
      destinations: planCDests,
      rentals: planCRentals,
    }),
  ];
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

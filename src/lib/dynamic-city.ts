import type {
  CityItem,
  CustomHotelPreference,
  DatasetBundle,
  DestinationItem,
  HotelItem,
  TransportItem,
} from "@/types/trip";

export function slugifyCityId(name: string): string {
  const clean = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "destinasi";
}

function makeShortCode(name: string): string {
  const words = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`;
  }
  return (words[0] || "DST").slice(0, 3);
}

const DEFAULT_FALLBACK_CITY: CityItem = {
  id: "bandung",
  name: "Bandung",
  shortCode: "BDG",
  province: "Jawa Barat",
  tagline: "Udara sejuk pegunungan, ikon Gedung Sate, dan wisata keluarga",
  heroImage: "/images/bandung.jpg",
  weatherImage: "/images/bandung.jpg",
  weatherTempC: 22,
  weatherCondition: "Sejuk Berawan",
  defaultHubCode: "BDG",
  defaultHubName: "Stasiun Bandung",
  hubLat: -6.9126,
  hubLng: 107.6024,
  centerLat: -6.914,
  centerLng: 107.628,
  defaultZoom: 12,
  mealCostPerPaxPerDay: 90_000,
  culinarySpot: "Kuliner Braga & Riau",
};

export function buildDynamicCity(input: {
  id?: string;
  name: string;
  province: string;
  lat: number;
  lng: number;
}): CityItem {
  const id = input.id || slugifyCityId(input.name);
  const code = makeShortCode(input.name);
  return {
    id,
    name: input.name,
    shortCode: code,
    province: input.province || "Indonesia",
    tagline: `Jelajahi destinasi unggulan di ${input.name}`,
    heroImage: "/images/jogja-coast.jpg",
    weatherImage: "/images/bali-coast.jpg",
    weatherTempC: 27,
    weatherCondition: "Cerah Berawan",
    defaultHubCode: code,
    defaultHubName: `Pusat Kota ${input.name}`,
    hubLat: input.lat,
    hubLng: input.lng,
    centerLat: input.lat,
    centerLng: input.lng,
    defaultZoom: 11,
    mealCostPerPaxPerDay: 85_000,
    culinarySpot: `Kuliner Malam ${input.name}`,
  };
}

export function buildFallbackDestinations(city: CityItem): DestinationItem[] {
  return [
    {
      id: `${city.id}-landmark`,
      cityId: city.id,
      name: `Landmark Utama ${city.name}`,
      shortName: `${city.name} Utama`,
      category: "Budaya",
      ticketPricePerPax: 40_000,
      recommendedDurationHours: 3,
      description: `Titik wisata pusat di ${city.name}.`,
      imageUrl: "/images/jogja-hero.jpg",
      mapX: 48,
      mapY: 42,
      lat: city.centerLat + 0.018,
      lng: city.centerLng + 0.022,
    },
    {
      id: `${city.id}-alam`,
      cityId: city.id,
      name: `Wisata Alam ${city.name}`,
      shortName: `Alam ${city.shortCode}`,
      category: "Alam",
      ticketPricePerPax: 50_000,
      recommendedDurationHours: 4,
      description: `Wisata alam terbuka di sekitar ${city.name}.`,
      imageUrl: "/images/jogja-coast.jpg",
      mapX: 72,
      mapY: 64,
      lat: city.centerLat - 0.032,
      lng: city.centerLng + 0.045,
      optionalRental: {
        id: `rent-${city.id}-local`,
        label: `Sewa Kendaraan Lokal ${city.name}`,
        unitLabel: "unit",
        pricePerUnit: 120_000,
        capacity: 2,
        description: `Opsional sewa motor lokal di ${city.name}.`,
      },
    },
  ];
}

export function buildFallbackHotels(city: CityItem): HotelItem[] {
  return [
    {
      id: `htl-${city.id}-resort`,
      cityId: city.id,
      name: `Hotel ${city.name} Central`,
      area: city.name,
      pricePerRoomPerNight: 1_100_000,
      guestsPerRoom: 2,
      rating: 4.6,
      facilities: ["amenities", "wifi", "ac", "breakfast"],
      rooms: [
        {
          roomType: "Standard Room",
          bedType: "Normal Size",
          pricePerNight: 1_100_000,
          facilities: ["amenities", "wifi", "ac"],
        },
        {
          roomType: "Superior Room",
          bedType: "Queen Size",
          pricePerNight: 1_900_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
        {
          roomType: "Deluxe Room",
          bedType: "King Size",
          pricePerNight: 2_800_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
      ],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Akomodasi di area pusat ${city.name}.`,
    },
  ];
}

export function buildFallbackTransports(city: CityItem): TransportItem[] {
  return [
    {
      id: `trs-mobil-bogor-${city.id}`,
      cityId: city.id,
      name: "Mobil",
      type: "mobil",
      originCity: "Bogor",
      originCode: "BGR",
      originName: "Bogor",
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: 550_000,
      pricingUnit: "per_armada",
      capacityPerArmada: 5,
      notes: `Mobil antar kota dari Bogor ke ${city.name}.`,
    },
    {
      id: `trs-kereta-tangerang-${city.id}`,
      cityId: city.id,
      name: "Kereta",
      type: "kereta",
      originCity: "Tangerang",
      originCode: "TNG",
      originName: "Tangerang",
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: 400_000,
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: `Tiket kereta per orang ke ${city.name}.`,
    },
    {
      id: `trs-pesawat-jakarta-${city.id}`,
      cityId: city.id,
      name: "Pesawat",
      type: "pesawat",
      originCity: "Jakarta",
      originCode: "CGK",
      originName: "Jakarta",
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: 1_250_000,
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: `Tiket pesawat per orang dari Jakarta ke ${city.name}.`,
    },
  ];
}

// Live runtime registry populated directly from CSV DatasetBundle + custom Nominatim items
let baseDataset: DatasetBundle = {
  cities: [DEFAULT_FALLBACK_CITY],
  origins: ["Bogor", "Jakarta", "Tangerang"],
  destinations: [],
  hotels: [],
  transports: [],
};
const customCityMap = new Map<string, CityItem>();
const customDestinationList: DestinationItem[] = [];

export function syncBaseDataset(dataset: DatasetBundle) {
  baseDataset = dataset;
}

export function syncDynamicRegistry(
  cities: CityItem[],
  destinations: DestinationItem[],
) {
  customCityMap.clear();
  for (const c of cities) customCityMap.set(c.id, c);
  customDestinationList.length = 0;
  customDestinationList.push(...destinations);
}

export function getCsvCities(): CityItem[] {
  return baseDataset.cities;
}

export function getCsvOrigins(): string[] {
  return baseDataset.origins;
}

export function getCsvDestinations(): DestinationItem[] {
  return baseDataset.destinations;
}

export function resolveCity(cityId: string): CityItem {
  return (
    baseDataset.cities.find((c) => c.id === cityId) ??
    customCityMap.get(cityId) ??
    baseDataset.cities[0] ??
    DEFAULT_FALLBACK_CITY
  );
}

export function isCsvCity(cityId: string): boolean {
  return baseDataset.cities.some((c) => c.id === cityId);
}

export function resolveAllCities(): CityItem[] {
  const ids = new Set(baseDataset.cities.map((c) => c.id));
  const extra = Array.from(customCityMap.values()).filter((c) => !ids.has(c.id));
  return [...baseDataset.cities, ...extra];
}

export function resolveDestinations(cityId: string): DestinationItem[] {
  const base = baseDataset.destinations.filter((d) => d.cityId === cityId);
  const custom = customDestinationList.filter((d) => d.cityId === cityId);
  if (base.length > 0 || custom.length > 0) {
    return [...base, ...custom];
  }
  return buildFallbackDestinations(resolveCity(cityId));
}

export function resolveHotels(cityId: string): HotelItem[] {
  const base = baseDataset.hotels.filter((h) => h.cityId === cityId);
  if (base.length > 0) return base;
  return buildFallbackHotels(resolveCity(cityId));
}

export function buildCustomHotelItem(
  city: CityItem,
  pref: CustomHotelPreference,
): HotelItem {
  const basePrice = Math.max(150_000, Math.round(pref.pricePerNight || 800_000));
  const superiorPrice = Math.round((basePrice * 1.25) / 10_000) * 10_000;
  const deluxePrice = Math.round((basePrice * 1.6) / 10_000) * 10_000;

  return {
    id: `custom-htl-${slugifyCityId(pref.name)}`,
    cityId: city.id,
    name: pref.name.trim(),
    area: pref.area?.trim() || city.name,
    pricePerRoomPerNight: basePrice,
    guestsPerRoom: 2,
    rating: 4.5,
    facilities: ["amenities", "wifi", "ac", "breakfast"],
    rooms: [
      {
        roomType: "Standard Room",
        bedType: "Normal Size",
        pricePerNight: basePrice,
        facilities: ["amenities", "wifi", "ac"],
      },
      {
        roomType: "Superior Room",
        bedType: "Queen Size",
        pricePerNight: superiorPrice,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
      },
      {
        roomType: "Deluxe Room",
        bedType: "King Size",
        pricePerNight: deluxePrice,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
      },
    ],
    imageUrl: "/images/hotel-pool.jpg",
    description: `Hotel pilihan pengguna di ${city.name} dengan estimasi harga input sendiri.`,
  };
}

export function buildExtraTransportOptions(
  city: CityItem,
  originCity?: string,
): TransportItem[] {
  const origin = originCity?.trim() || "Jakarta";
  const originCode = makeShortCode(origin);
  const isBali = city.id === "bali";
  const isMalang = city.id === "malang";

  const travelPrice = isBali ? 480_000 : isMalang ? 320_000 : 185_000;
  const busPrice = isBali ? 420_000 : isMalang ? 260_000 : 140_000;
  const hiacePrice = isBali ? 2_600_000 : isMalang ? 1_650_000 : 1_100_000;
  const carDriverPrice = isBali ? 1_350_000 : isMalang ? 850_000 : 620_000;

  return [
    {
      id: `est-travel-${city.id}`,
      cityId: city.id,
      name: isBali ? "Travel + Ferry" : "Travel / Shuttle Eksekutif",
      type: "travel",
      originCity: origin,
      originCode,
      originName: origin,
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: travelPrice,
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: `Travel/shuttle antar kota dari ${origin} ke ${city.name}.`,
      isEstimate: true,
    },
    {
      id: `est-bus-${city.id}`,
      cityId: city.id,
      name: isBali ? "Bus Eksekutif + Ferry" : "Bus Eksekutif Antar Kota",
      type: "bus",
      originCity: origin,
      originCode,
      originName: origin,
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: busPrice,
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: `Tiket bus eksekutif dari ${origin} ke ${city.name}.`,
      isEstimate: true,
    },
    {
      id: `est-car-driver-${city.id}`,
      cityId: city.id,
      name: "Sewa Mobil + Sopir",
      type: "mobil",
      originCity: origin,
      originCode,
      originName: origin,
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: carDriverPrice,
      pricingUnit: "per_armada",
      capacityPerArmada: 5,
      notes: `Sewa mobil dengan sopir per armada (maks 5 penumpang).`,
      isEstimate: true,
    },
    {
      id: `est-hiace-${city.id}`,
      cityId: city.id,
      name: "Sewa Hiace / Minibus",
      type: "mobil",
      originCity: origin,
      originCode,
      originName: origin,
      destinationCode: city.shortCode,
      destinationName: city.name,
      estimatedPrice: hiacePrice,
      pricingUnit: "per_armada",
      capacityPerArmada: 12,
      notes: `Sewa minibus rombongan (maks 12 penumpang) dari ${origin}.`,
      isEstimate: true,
    },
  ];
}

export function resolveTransportOptions(
  cityId: string,
  originCity?: string,
): TransportItem[] {
  const city = resolveCity(cityId);
  const base = baseDataset.transports.filter((t) => t.cityId === cityId);
  const primaryAll = base.length > 0 ? base : buildFallbackTransports(city);
  const normalizedOrigin = originCity?.trim().toLowerCase() ?? "";

  const matched = normalizedOrigin
    ? primaryAll.filter(
        (t) => t.originCity.toLowerCase() === normalizedOrigin,
      )
    : primaryAll;

  const extras = buildExtraTransportOptions(city, originCity);
  return [...matched, ...extras];
}

export function resolveTransports(
  cityId: string,
  originCity?: string,
): TransportItem[] {
  const base = baseDataset.transports.filter((t) => t.cityId === cityId);
  const list = base.length > 0 ? base : buildFallbackTransports(resolveCity(cityId));
  if (originCity && originCity.trim()) {
    const matched = list.filter(
      (t) => t.originCity.toLowerCase() === originCity.trim().toLowerCase(),
    );
    if (matched.length > 0) return matched;
  }
  return list;
}

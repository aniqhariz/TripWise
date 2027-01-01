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
      id: `htl-${city.id}-guesthouse`,
      cityId: city.id,
      name: `Guesthouse Pusat ${city.name}`,
      stayType: "guesthouse",
      area: city.name,
      pricePerRoomPerNight: 250_000,
      guestsPerRoom: 2,
      rating: 4.4,
      facilities: ["amenities", "wifi", "ac"],
      rooms: [
        {
          roomType: "Standard Room",
          bedType: "Double Bed",
          pricePerNight: 250_000,
          facilities: ["amenities", "wifi", "ac"],
        },
        {
          roomType: "Superior Room",
          bedType: "Queen Size",
          pricePerNight: 340_000,
          facilities: ["amenities", "wifi", "ac"],
        },
      ],
      imageUrl: city.heroImage,
      description: `Penginapan guesthouse nyaman dan terjangkau di pusat ${city.name}.`,
    },
    {
      id: `htl-${city.id}-standar`,
      cityId: city.id,
      name: `Hotel Standar ${city.name}`,
      stayType: "hotel",
      area: city.name,
      pricePerRoomPerNight: 390_000,
      guestsPerRoom: 2,
      rating: 4.5,
      facilities: ["amenities", "wifi", "ac", "breakfast"],
      rooms: [
        {
          roomType: "Standard Room",
          bedType: "Twin / Double",
          pricePerNight: 390_000,
          facilities: ["amenities", "wifi", "ac"],
        },
        {
          roomType: "Superior Room",
          bedType: "Queen Size",
          pricePerNight: 520_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
        {
          roomType: "Deluxe Room",
          bedType: "King Size",
          pricePerNight: 690_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
      ],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Hotel bintang 3 standar di area strategis ${city.name}.`,
    },
    {
      id: `htl-${city.id}-resort`,
      cityId: city.id,
      name: `Hotel & Resort ${city.name}`,
      stayType: "hotel",
      area: city.name,
      pricePerRoomPerNight: 950_000,
      guestsPerRoom: 2,
      rating: 4.7,
      facilities: ["amenities", "wifi", "ac", "breakfast"],
      rooms: [
        {
          roomType: "Superior Room",
          bedType: "Queen Size",
          pricePerNight: 950_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
        {
          roomType: "Deluxe Room",
          bedType: "King Size",
          pricePerNight: 1_450_000,
          facilities: ["amenities", "wifi", "ac", "breakfast"],
        },
      ],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Akomodasi bintang 4 di kawasan favorit ${city.name}.`,
    },
  ];
}

function buildVerifiedCityStays(city: CityItem): HotelItem[] {
  if (city.id === "bandung") {
    return [
      {
        id: "bdg-bobopod-alun",
        cityId: "bandung",
        name: "Bobopod Alun-Alun Bandung",
        stayType: "pod",
        area: "Alun-Alun / Kepatihan",
        pricePerRoomPerNight: 155_000,
        guestsPerRoom: 1,
        rating: 4.6,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Earth Single Pod",
            bedType: "Single Pod",
            pricePerNight: 155_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Sky Double Pod",
            bedType: "Double Pod",
            pricePerNight: 220_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bandung.jpg",
        description: "Hotel kapsul modern dekat Alun-Alun Bandung dan Braga.",
      },
      {
        id: "bdg-bobopod-paskal",
        cityId: "bandung",
        name: "Bobopod Paskal Bandung",
        stayType: "pod",
        area: "Pasir Kaliki / Cicendo",
        pricePerRoomPerNight: 185_000,
        guestsPerRoom: 2,
        rating: 4.6,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Earth Single Pod",
            bedType: "Single Pod",
            pricePerNight: 185_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Sky Double Pod",
            bedType: "Double Pod",
            pricePerNight: 250_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bandung.jpg",
        description: "Pod kapsul dekat Paskal Hyper Square dan Stasiun Bandung.",
      },
      {
        id: "bdg-bobopod-dago",
        cityId: "bandung",
        name: "Bobopod Dago Bandung",
        stayType: "pod",
        area: "Dago / Citarum",
        pricePerRoomPerNight: 175_000,
        guestsPerRoom: 2,
        rating: 4.7,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Earth Single Pod",
            bedType: "Single Pod",
            pricePerNight: 175_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Sky Double Pod",
            bedType: "Double Pod",
            pricePerNight: 245_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bandung.jpg",
        description: "Hotel pod dekat kawasan Riau, Gedung Sate, dan Dago.",
      },
      {
        id: "bdg-hotel-bintang3",
        cityId: "bandung",
        name: "Hotel Bintang 3 Area Braga",
        stayType: "hotel",
        area: "Braga / Pusat Kota",
        pricePerRoomPerNight: 390_000,
        guestsPerRoom: 2,
        rating: 4.5,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Twin / Double",
            pricePerNight: 390_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Superior Room",
            bedType: "Queen Size",
            pricePerNight: 520_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
          {
            roomType: "Deluxe Room",
            bedType: "King Size",
            pricePerNight: 680_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
        ],
        imageUrl: "/images/hotel-pool.jpg",
        description: "Hotel standar bintang 3 di pusat kota Bandung.",
      },
      {
        id: "bdg-guesthouse-pusat",
        cityId: "bandung",
        name: "Guesthouse Riau & Citarum",
        stayType: "guesthouse",
        area: "Bandung Wetan",
        pricePerRoomPerNight: 260_000,
        guestsPerRoom: 2,
        rating: 4.4,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Double Bed",
            pricePerNight: 260_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Family Room",
            bedType: "Queen Size",
            pricePerNight: 390_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bandung.jpg",
        description: "Guesthouse tenang untuk liburan rombongan hemat di Bandung.",
      },
    ];
  }

  if (city.id === "malang") {
    return [
      {
        id: "mlg-bobopod-alun",
        cityId: "malang",
        name: "Bobopod Alun-Alun Malang",
        stayType: "pod",
        area: "Alun-Alun Merdeka, Klojen",
        pricePerRoomPerNight: 155_000,
        guestsPerRoom: 2,
        rating: 4.7,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Earth Single Pod",
            bedType: "Single Pod",
            pricePerNight: 155_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Sky Double Pod",
            bedType: "Double Pod",
            pricePerNight: 245_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bromo.jpg",
        description: "Hotel kapsul modern tepat di kawasan Alun-Alun Merdeka Malang.",
      },
      {
        id: "mlg-hotel-bintang3",
        cityId: "malang",
        name: "Hotel Bintang 3 Kayutangan",
        stayType: "hotel",
        area: "Klojen / Kayutangan",
        pricePerRoomPerNight: 320_000,
        guestsPerRoom: 2,
        rating: 4.5,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Twin / Double",
            pricePerNight: 320_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Superior Room",
            bedType: "Queen Size",
            pricePerNight: 430_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
          {
            roomType: "Deluxe Room",
            bedType: "King Size",
            pricePerNight: 560_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
        ],
        imageUrl: "/images/hotel-pool.jpg",
        description: "Hotel standar nyaman dekat Kayutangan Heritage dan Stasiun Malang.",
      },
      {
        id: "mlg-guesthouse-klojen",
        cityId: "malang",
        name: "Guesthouse Keluarga Malang",
        stayType: "guesthouse",
        area: "Lowokwaru / Klojen",
        pricePerRoomPerNight: 230_000,
        guestsPerRoom: 2,
        rating: 4.4,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Double Bed",
            pricePerNight: 230_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Superior Room",
            bedType: "Queen Size",
            pricePerNight: 320_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bromo.jpg",
        description: "Penginapan guesthouse ekonomis di area tenang Kota Malang.",
      },
    ];
  }

  if (city.id === "bali") {
    // Bali has Bobocabin (glamping cabin), not urban Bobopod capsule hotels
    return [
      {
        id: "bali-bobocabin-ubud",
        cityId: "bali",
        name: "Bobocabin Ubud",
        stayType: "cabin",
        area: "Tegalalang, Gianyar",
        pricePerRoomPerNight: 650_000,
        guestsPerRoom: 2,
        rating: 4.8,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
        rooms: [
          {
            roomType: "Standard Cabin",
            bedType: "Queen Size",
            pricePerNight: 650_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Deluxe Cabin",
            bedType: "King Size",
            pricePerNight: 980_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
          {
            roomType: "Family Cabin",
            bedType: "King + Twin",
            pricePerNight: 1_280_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
        ],
        imageUrl: "/images/bali-coast.jpg",
        description: "Kabin alam pintar dengan panorama terasering sawah Tegalalang.",
      },
      {
        id: "bali-bobocabin-kintamani",
        cityId: "bali",
        name: "Bobocabin Kintamani",
        stayType: "cabin",
        area: "Kedisan, Kintamani",
        pricePerRoomPerNight: 750_000,
        guestsPerRoom: 2,
        rating: 4.8,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
        rooms: [
          {
            roomType: "Standard Cabin",
            bedType: "Queen Size",
            pricePerNight: 750_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Deluxe Cabin",
            bedType: "King Size",
            pricePerNight: 1_120_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
          {
            roomType: "Hot Tub Cabin",
            bedType: "King Size",
            pricePerNight: 1_380_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
        ],
        imageUrl: "/images/bali-coast.jpg",
        description: "Kabin modern menghadap langsung Danau dan Gunung Batur.",
      },
      {
        id: "bali-hotel-bintang3",
        cityId: "bali",
        name: "Hotel Bintang 3 Area Kuta",
        stayType: "hotel",
        area: "Kuta / Denpasar",
        pricePerRoomPerNight: 340_000,
        guestsPerRoom: 2,
        rating: 4.4,
        facilities: ["amenities", "wifi", "ac", "breakfast"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Twin / Double",
            pricePerNight: 340_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Superior Room",
            bedType: "Queen Size",
            pricePerNight: 460_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
          {
            roomType: "Deluxe Room",
            bedType: "King Size",
            pricePerNight: 650_000,
            facilities: ["amenities", "wifi", "ac", "breakfast"],
          },
        ],
        imageUrl: "/images/hotel-pool.jpg",
        description: "Hotel standar bintang 3 dekat area pantai dan akses bandara.",
      },
      {
        id: "bali-guesthouse-sanur",
        cityId: "bali",
        name: "Guesthouse Santai Sanur",
        stayType: "guesthouse",
        area: "Sanur, Denpasar",
        pricePerRoomPerNight: 270_000,
        guestsPerRoom: 2,
        rating: 4.5,
        facilities: ["amenities", "wifi", "ac"],
        rooms: [
          {
            roomType: "Standard Room",
            bedType: "Double Bed",
            pricePerNight: 270_000,
            facilities: ["amenities", "wifi", "ac"],
          },
          {
            roomType: "Superior Room",
            bedType: "Queen Size",
            pricePerNight: 380_000,
            facilities: ["amenities", "wifi", "ac"],
          },
        ],
        imageUrl: "/images/bali-coast.jpg",
        description: "Penginapan guesthouse nyaman dekat pantai Sanur.",
      },
    ];
  }

  return [];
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
  const city = resolveCity(cityId);
  const base = baseDataset.hotels
    .filter((h) => h.cityId === cityId)
    .map((h) => ({ ...h, stayType: h.stayType ?? ("hotel" as const) }));
  const extras = buildVerifiedCityStays(city);
  if (base.length > 0 || extras.length > 0) {
    return [...extras, ...base];
  }
  return buildFallbackHotels(city);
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

const ORIGIN_COORDS: Record<string, { lat: number; lng: number }> = {
  jakarta: { lat: -6.2088, lng: 106.8456 },
  bogor: { lat: -6.5971, lng: 106.806 },
  tangerang: { lat: -6.1783, lng: 106.6319 },
  bekasi: { lat: -6.2383, lng: 106.9756 },
  depok: { lat: -6.4025, lng: 106.7942 },
  bandung: { lat: -6.9175, lng: 107.6191 },
  cimahi: { lat: -6.8722, lng: 107.5425 },
  cirebon: { lat: -6.732, lng: 108.5523 },
  sukabumi: { lat: -6.9277, lng: 106.93 },
  tasikmalaya: { lat: -7.3274, lng: 108.2207 },
  serang: { lat: -6.1149, lng: 106.1502 },
  cilegon: { lat: -6.0025, lng: 106.011 },
  semarang: { lat: -6.9667, lng: 110.4167 },
  yogyakarta: { lat: -7.7956, lng: 110.3695 },
  jogja: { lat: -7.7956, lng: 110.3695 },
  solo: { lat: -7.5755, lng: 110.8243 },
  surakarta: { lat: -7.5755, lng: 110.8243 },
  magelang: { lat: -7.4797, lng: 110.2177 },
  purwokerto: { lat: -7.4243, lng: 109.2302 },
  kudus: { lat: -6.8048, lng: 110.8405 },
  surabaya: { lat: -7.2575, lng: 112.7521 },
  malang: { lat: -7.9666, lng: 112.6326 },
  sidoarjo: { lat: -7.4478, lng: 112.7183 },
  banyuwangi: { lat: -8.2192, lng: 114.3691 },
  kediri: { lat: -7.848, lng: 112.0178 },
  denpasar: { lat: -8.65, lng: 115.2167 },
  bali: { lat: -8.4095, lng: 115.1889 },
  ubud: { lat: -8.5069, lng: 115.2625 },
  kuta: { lat: -8.7185, lng: 115.1686 },
  canggu: { lat: -8.6478, lng: 115.1385 },
  medan: { lat: 3.5952, lng: 98.6722 },
  palembang: { lat: -2.9761, lng: 104.7754 },
  lampung: { lat: -5.3971, lng: 105.2668 },
  "bandar lampung": { lat: -5.3971, lng: 105.2668 },
  padang: { lat: -0.9471, lng: 100.4172 },
  pekanbaru: { lat: 0.5071, lng: 101.4478 },
  batam: { lat: 1.0456, lng: 104.0305 },
  makassar: { lat: -5.1477, lng: 119.4327 },
  manado: { lat: 1.4748, lng: 124.8421 },
  balikpapan: { lat: -1.2379, lng: 116.8529 },
  samarinda: { lat: -0.5022, lng: 117.1536 },
  banjarmasin: { lat: -3.3186, lng: 114.5944 },
  pontianak: { lat: -0.0263, lng: 109.3425 },
  mataram: { lat: -8.5833, lng: 116.1167 },
  lombok: { lat: -8.65, lng: 116.3249 },
  kupang: { lat: -10.1772, lng: 123.607 },
  "labuan bajo": { lat: -8.4964, lng: 119.8877 },
  ambon: { lat: -3.6954, lng: 128.1814 },
  jayapura: { lat: -2.5337, lng: 140.7181 },
  sorong: { lat: -0.8762, lng: 131.2558 },
};

function getOriginCoordinates(
  originCity?: string,
  explicitLat?: number,
  explicitLng?: number,
): { lat: number; lng: number } | null {
  if (
    typeof explicitLat === "number" &&
    typeof explicitLng === "number" &&
    Number.isFinite(explicitLat) &&
    Number.isFinite(explicitLng)
  ) {
    return { lat: explicitLat, lng: explicitLng };
  }
  const key = (originCity?.trim() || "Jakarta")
    .toLowerCase()
    .replace(/^(kota|kabupaten|kab\.)\s+/i, "");
  if (ORIGIN_COORDS[key]) return ORIGIN_COORDS[key];
  const partial = Object.entries(ORIGIN_COORDS).find(
    ([name]) => key.includes(name) || name.includes(key),
  );
  return partial ? partial[1] : null;
}

function getRoadCluster(lat: number, lng: number): string {
  // Kepulauan Riau (Batam/Bintan)
  if (lat >= 0.6 && lat <= 1.3 && lng >= 103.8 && lng <= 104.8) return "kepri";
  // Jawa (incl. Madura)
  if (lat >= -8.9 && lat <= -5.8 && lng >= 105.0 && lng <= 114.42) return "jawa";
  // Bali
  if (lat >= -8.9 && lat <= -8.0 && lng > 114.42 && lng <= 115.72) return "bali";
  // Lombok
  if (lat >= -9.0 && lat <= -8.1 && lng >= 115.8 && lng <= 116.8) return "lombok";
  // Sumatra mainland
  if (lat >= -6.1 && lat <= 5.7 && lng >= 95.0 && lng <= 106.2) return "sumatra";
  // Kalimantan
  if (lat >= -4.2 && lat <= 4.5 && lng >= 108.7 && lng <= 119.1) return "kalimantan";
  // Sulawesi
  if (lat >= -5.9 && lat <= 1.9 && lng >= 118.7 && lng <= 125.3) return "sulawesi";
  // Papua mainland
  if (lat >= -9.2 && lat <= -0.2 && lng >= 130.5 && lng <= 141.1) return "papua";
  // Maluku
  if (lat >= -8.5 && lat <= 2.5 && lng >= 125.5 && lng <= 135.0) return "maluku";
  // Nusa Tenggara
  if (lat >= -11.0 && lat <= -8.0 && lng > 116.8 && lng <= 125.5) return "ntt";
  return "other";
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return r * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function estimatePrivateVehicleOption(
  city: CityItem,
  originCity?: string,
  originLat?: number,
  originLng?: number,
): TransportItem | null {
  const originName = originCity?.trim() || "Jakarta";
  const originCoords = getOriginCoordinates(originName, originLat, originLng);
  if (!originCoords) return null;

  const destCoords = { lat: city.centerLat, lng: city.centerLng };
  const originCluster = getRoadCluster(originCoords.lat, originCoords.lng);
  const destCluster = getRoadCluster(destCoords.lat, destCoords.lng);

  // Exclude private vehicle when origin & destination are separated by sea/island
  if (originCluster === "other" || destCluster === "other") return null;
  if (originCluster !== destCluster) return null;

  const straightKm = haversineKm(originCoords, destCoords);
  const oneWayKm = Math.max(10, Math.round(straightKm * 1.28));
  if (oneWayKm > 1400) return null;

  const roundTripKm = oneWayKm * 2;
  const kmPerLiter = 12;
  const fuelPricePerLiter = 15_950; // Acuan Pertamax per 1 Januari 2027
  const liters = Math.max(1, Math.round(roundTripKm / kmPerLiter));
  const rawFuelCost = (roundTripKm / kmPerLiter) * fuelPricePerLiter;
  const fuelCost = Math.max(
    35_000,
    Math.ceil(rawFuelCost / 10_000) * 10_000,
  );

  return {
    id: `est-private-${city.id}`,
    cityId: city.id,
    name: "Kendaraan Pribadi",
    type: "mobil",
    originCity: originName,
    originCode: makeShortCode(originName),
    originName,
    destinationCode: city.shortCode,
    destinationName: city.name,
    estimatedPrice: fuelCost,
    pricingUnit: "per_armada",
    capacityPerArmada: 5,
    notes: `Pertamax PP ~${roundTripKm.toLocaleString("id-ID")} km (~${liters} L @ Rp 15.950/L)`,
    isEstimate: true,
  };
}

export function buildExtraTransportOptions(
  city: CityItem,
  originCity?: string,
  originLat?: number,
  originLng?: number,
): TransportItem[] {
  const origin = originCity?.trim() || "Jakarta";
  const originCode = makeShortCode(origin);
  const isBali = city.id === "bali";
  const isMalang = city.id === "malang";

  const travelPrice = isBali ? 480_000 : isMalang ? 320_000 : 185_000;
  const busPrice = isBali ? 420_000 : isMalang ? 260_000 : 140_000;
  const hiacePrice = isBali ? 2_600_000 : isMalang ? 1_650_000 : 1_100_000;
  const carDriverPrice = isBali ? 1_350_000 : isMalang ? 850_000 : 620_000;

  const privateCar = estimatePrivateVehicleOption(
    city,
    originCity,
    originLat,
    originLng,
  );

  return [
    ...(privateCar ? [privateCar] : []),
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
  originLat?: number,
  originLng?: number,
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

  const extras = buildExtraTransportOptions(city, originCity, originLat, originLng);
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

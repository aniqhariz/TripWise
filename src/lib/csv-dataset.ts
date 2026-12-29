import fs from "node:fs";
import path from "node:path";
import type {
  CityItem,
  DatasetBundle,
  DestinationCategory,
  DestinationItem,
  FacilityKey,
  HotelItem,
  HotelRoomOption,
  RoomType,
  TransportItem,
  TransportType,
} from "@/types/trip";

export interface PublicUserAccount {
  fullName: string;
  username: string;
  email: string;
}

export interface ServerUserAccount extends PublicUserAccount {
  password: string;
}

// RFC-4180 compliant minimal CSV parser (handles CRLF, quoted commas, escaped quotes)
export function parseCsv(rawText: string): Record<string, string>[] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // Ignore CR before LF
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? "";
    });
    return record;
  });
}

function readCsvFile(filename: string): Record<string, string>[] {
  const filePath = path.join(process.cwd(), "dataset", filename);
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, "utf8");
  return parseCsv(content);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toBool(value: string): boolean {
  return value.trim().toLowerCase() === "true";
}

function toNumber(value: string, fallback = 0): number {
  const n = Number(value.trim());
  return Number.isFinite(n) ? n : fallback;
}

const CITY_METADATA: Record<
  string,
  Omit<CityItem, "id" | "name">
> = {
  bandung: {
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
  },
  bali: {
    shortCode: "DPS",
    province: "Bali",
    tagline: "Pantai pasir putih tebing kapur, pura tepi laut, dan resort tropis",
    heroImage: "/images/bali-coast.jpg",
    weatherImage: "/images/hotel-pool.jpg",
    weatherTempC: 30,
    weatherCondition: "Cerah Tropis",
    defaultHubCode: "DPS",
    defaultHubName: "Bandara Ngurah Rai",
    hubLat: -8.7467,
    hubLng: 115.1668,
    centerLat: -8.74,
    centerLng: 115.14,
    defaultZoom: 10,
    mealCostPerPaxPerDay: 115_000,
    culinarySpot: "Seafood Pantai Jimbaran",
  },
  malang: {
    shortCode: "MLG",
    province: "Jawa Timur",
    tagline: "Wisata sejarah kota Malang, udara sejuk Batu, dan air terjun",
    heroImage: "/images/bromo.jpg",
    weatherImage: "/images/bromo.jpg",
    weatherTempC: 21,
    weatherCondition: "Sejuk Pagi",
    defaultHubCode: "MLG",
    defaultHubName: "Stasiun Malang Kotabaru",
    hubLat: -7.9776,
    hubLng: 112.6371,
    centerLat: -7.93,
    centerLng: 112.56,
    defaultZoom: 11,
    mealCostPerPaxPerDay: 80_000,
    culinarySpot: "Kuliner Alun-Alun Batu",
  },
};

function mapTransportType(vehicle: string): {
  type: TransportType;
  pricingUnit: "per_person" | "per_armada";
  capacityPerArmada: number;
  notes: string;
} {
  const v = vehicle.trim().toLowerCase();
  if (v.includes("pesawat")) {
    return {
      type: "pesawat",
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: "Harga estimasi per tiket orang (sekali jalan antar kota).",
    };
  }
  if (v.includes("kereta")) {
    return {
      type: "kereta",
      pricingUnit: "per_person",
      capacityPerArmada: 1,
      notes: "Harga estimasi per tiket kursi kereta antar kota.",
    };
  }
  return {
    type: "mobil",
    pricingUnit: "per_armada",
    capacityPerArmada: 5,
    notes: "Harga estimasi per 1 unit mobil antar kota (kapasitas hingga 5 orang).",
  };
}

function originCode(origin: string): string {
  const o = origin.trim().toLowerCase();
  if (o.includes("jakarta")) return "CGK";
  if (o.includes("bogor")) return "BGR";
  if (o.includes("tangerang")) return "TNG";
  return origin.trim().slice(0, 3).toUpperCase();
}

export function loadServerDataset(): DatasetBundle {
  const destRows = readCsvFile("Destinasi_cleaned.csv");
  const fasRows = readCsvFile("Fasilitas_cleaned.csv");
  const hotelRows = readCsvFile("Hotel_cleaned.csv");
  const transRows = readCsvFile("Transportasi_cleaned.csv");

  // 1. Cities derived uniquely from dataset CSVs
  const cityNames = new Set<string>();
  destRows.forEach((r) => r.nama_kota && cityNames.add(r.nama_kota));
  hotelRows.forEach((r) => r.nama_kota && cityNames.add(r.nama_kota));
  transRows.forEach((r) => r.kota_tujuan && cityNames.add(r.kota_tujuan));

  const cities: CityItem[] = Array.from(cityNames).map((name) => {
    const id = slugify(name);
    const meta = CITY_METADATA[id] ?? {
      shortCode: name.slice(0, 3).toUpperCase(),
      province: "Indonesia",
      tagline: `Jelajahi destinasi unggulan di ${name}`,
      heroImage: "/images/jogja-coast.jpg",
      weatherImage: "/images/bali-coast.jpg",
      weatherTempC: 27,
      weatherCondition: "Cerah",
      defaultHubCode: name.slice(0, 3).toUpperCase(),
      defaultHubName: `Pusat Kota ${name}`,
      hubLat: -6.9147,
      hubLng: 107.6098,
      centerLat: -6.9147,
      centerLng: 107.6098,
      defaultZoom: 11,
      mealCostPerPaxPerDay: 85_000,
      culinarySpot: `Kuliner Malam ${name}`,
    };
    return {
      id,
      name,
      ...meta,
    };
  });

  // 2. Room facilities map from Fasilitas_cleaned.csv
  const roomFacilityMap = new Map<
    string,
    { bedType: string; facilities: FacilityKey[] }
  >();

  for (const row of fasRows) {
    const roomType = row.tipe_kamar;
    const facilities: FacilityKey[] = [];
    if (toBool(row.amenities)) facilities.push("amenities");
    if (toBool(row.wifi)) facilities.push("wifi");
    if (toBool(row.pendingin_ruangan)) facilities.push("ac");
    if (toBool(row.breakfast)) facilities.push("breakfast");
    roomFacilityMap.set(roomType.toLowerCase(), {
      bedType: row.tipe_kasur || "Normal Size",
      facilities,
    });
  }

  // 3. Destinations from Destinasi_cleaned.csv
  const validCategories: DestinationCategory[] = [
    "Budaya",
    "Alam",
    "Pantai",
    "Kuliner",
    "Keluarga",
  ];

  const destinations: DestinationItem[] = destRows.map((row) => {
    const cityId = slugify(row.nama_kota);
    const cityMeta = cities.find((c) => c.id === cityId);
    const rawCat = row.kategori as DestinationCategory;
    const category: DestinationCategory = validCategories.includes(rawCat)
      ? rawCat
      : "Budaya";
    const imageUrl =
      category === "Pantai"
        ? "/images/bali-coast.jpg"
        : category === "Alam"
          ? "/images/bromo.jpg"
          : cityMeta?.heroImage || "/images/bandung.jpg";

    const sewaLabel = row.sewa_label?.trim();
    const sewaHarga = toNumber(row.sewa_harga || "", 0);

    return {
      id: `${cityId}-${slugify(row.nama_wisata)}`,
      cityId,
      name: row.nama_wisata,
      shortName: row.nama_wisata,
      category,
      ticketPricePerPax: toNumber(row.harga_tiket, 0),
      recommendedDurationHours: toNumber(row.durasi_jam || "", 2.5),
      description:
        row.deskripsi ||
        `Destinasi ${category.toLowerCase()} populer di ${row.nama_kota}.`,
      imageUrl,
      mapX: 50,
      mapY: 50,
      lat: toNumber(row.lat || "", cityMeta?.centerLat ?? -6.9147),
      lng: toNumber(row.lng || "", cityMeta?.centerLng ?? 107.6098),
      optionalRental:
        sewaLabel && sewaHarga > 0
          ? {
              id: `rent-${cityId}-${slugify(sewaLabel)}`,
              label: sewaLabel,
              unitLabel: row.sewa_satuan || "unit",
              pricePerUnit: sewaHarga,
              capacity: Math.max(1, toNumber(row.sewa_kapasitas || "", 2)),
              description: `Opsi tambahan sewa kendaraan di lokasi ${row.nama_wisata}.`,
            }
          : undefined,
    };
  });

  // 4. Hotels grouped by (nama_kota, nama_hotel) with 3 room variants joined to Fasilitas_cleaned.csv
  const hotelGroups = new Map<string, HotelItem>();
  for (const row of hotelRows) {
    const cityId = slugify(row.nama_kota);
    const key = `${cityId}::${row.nama_hotel.toLowerCase()}`;
    const roomType = (row.tipe_kamar || "Standard Room") as RoomType;
    const fas = roomFacilityMap.get(roomType.toLowerCase()) ?? {
      bedType: "Normal Size",
      facilities: ["wifi", "ac", "amenities"] as FacilityKey[],
    };
    const roomOption: HotelRoomOption = {
      roomType,
      bedType: fas.bedType,
      pricePerNight: toNumber(row.harga_per_malam, 1_000_000),
      facilities: fas.facilities,
    };

    const existing = hotelGroups.get(key);
    if (existing) {
      existing.rooms.push(roomOption);
      // Keep union of facilities for quick hotel-level scanning
      const merged = new Set<FacilityKey>([
        ...existing.facilities,
        ...fas.facilities,
      ]);
      existing.facilities = Array.from(merged);
      existing.pricePerRoomPerNight = Math.min(
        ...existing.rooms.map((r) => r.pricePerNight),
      );
    } else {
      const cityMeta = cities.find((c) => c.id === cityId);
      hotelGroups.set(key, {
        id: `htl-${cityId}-${slugify(row.nama_hotel)}`,
        cityId,
        name: row.nama_hotel,
        area: row.nama_kota,
        pricePerRoomPerNight: roomOption.pricePerNight,
        guestsPerRoom: 2,
        rating: 4.7,
        facilities: [...fas.facilities],
        rooms: [roomOption],
        imageUrl: "/images/hotel-pool.jpg",
        description: `Hotel pilihan di ${row.nama_kota} dengan tipe kamar Standard, Superior, dan Deluxe (${cityMeta?.province || "Indonesia"}).`,
      });
    }
  }

  // Sort rooms by price ascending inside each hotel
  const hotels = Array.from(hotelGroups.values()).map((h) => ({
    ...h,
    rooms: [...h.rooms].sort((a, b) => a.pricePerNight - b.pricePerNight),
  }));

  // 5. Intercity transports from Transportasi_cleaned.csv
  const originsSet = new Set<string>();
  const transports: TransportItem[] = transRows.map((row) => {
    const cityId = slugify(row.kota_tujuan);
    const cityMeta = cities.find((c) => c.id === cityId);
    const meta = mapTransportType(row.kendaraan);
    if (row.kota_awal) originsSet.add(row.kota_awal);
    return {
      id: `trs-${slugify(row.kendaraan)}-${slugify(row.kota_awal)}-${cityId}`,
      cityId,
      name: row.kendaraan,
      type: meta.type,
      originCity: row.kota_awal,
      originCode: originCode(row.kota_awal),
      originName: row.kota_awal,
      destinationCode: cityMeta?.shortCode ?? row.kota_tujuan.slice(0, 3).toUpperCase(),
      destinationName: row.kota_tujuan,
      estimatedPrice: toNumber(row.estimasi_harga, 0),
      pricingUnit: meta.pricingUnit,
      capacityPerArmada: meta.capacityPerArmada,
      notes: meta.notes,
    };
  });

  return {
    cities,
    origins: Array.from(originsSet),
    destinations,
    hotels,
    transports,
  };
}

// Server-only helper for /api/auth/login (passwords never leave the server!)
export function loadServerUsers(): ServerUserAccount[] {
  return readCsvFile("Pengguna_cleaned.csv").map((row) => ({
    fullName: row.nama_lengkap,
    username: row.username,
    email: row.email,
    password: row.password,
  }));
}

export function loadPublicDemoUsernames(): PublicUserAccount[] {
  return loadServerUsers().map(({ fullName, username, email }) => ({
    fullName,
    username,
    email,
  }));
}

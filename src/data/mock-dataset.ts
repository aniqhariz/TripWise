import type { FacilityOption } from "@/types/trip";

/**
 * Skema fasilitas disinkronkan langsung dengan kolom `dataset/Fasilitas_cleaned.csv`:
 * amenities, wifi, pendingin_ruangan (AC), breakfast (Sarapan), dan tipe_kasur.
 * Data kota, destinasi, hotel, dan transportasi sekarang dibaca langsung dari
 * file CSV di `dataset/*.csv` melalui `src/lib/csv-dataset.ts`.
 */
export const FACILITY_OPTIONS: FacilityOption[] = [
  { key: "amenities", label: "Amenities" },
  { key: "wifi", label: "WiFi Gratis" },
  { key: "ac", label: "AC" },
  { key: "breakfast", label: "Sarapan" },
];

export const FACILITY_LABELS: Record<string, string> = Object.fromEntries(
  FACILITY_OPTIONS.map((item) => [item.key, item.label]),
);

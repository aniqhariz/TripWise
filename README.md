# TripWise

Aplikasi web perencanaan perjalanan berbasis **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS v4** dengan desain semi-glassmorphism palet 4-Blue (`#0D47A1`, `#2196F3`, `#90CAF9`, `#E3F2FD`).

## Alur Utama Aplikasi

1. **Halaman Awal Pre-Login (`/`)**: Form rencana awal (Kota Asal opsional, Cari Kota/Destinasi Tujuan, Tanggal Berangkat, Total Hari, Jumlah Anggota, Estimasi Batas Budget). Tidak ada pilihan Plan A/B di awal karena sistem yang menghitung dan menghasilkan opsinya.
2. **Login & Buat Profil (`/login`)**:
   - Mode **Masuk** memvalidasi username/email + password secara server-side melalui `POST /api/auth/login` terhadap `dataset/Pengguna_cleaned.csv` sehingga password tidak dikirim ke bundle browser.
   - Mode **Buat Profil Baru** membuat profil lokal baru untuk sesi prototipe.
   - Tersedia tombol *Masuk Cepat Demo* (`HadiKS`) yang langsung memuat data contoh Bandung jika menuju Dashboard.
   - Jika berasal dari form awal (`/`), setelah masuk otomatis diarahkan ke **Your Trips** (`/trips`).
3. **Dashboard (`/dashboard`)**:
   - **Empty State**: Ajakan memulai perjalanan baru di `/trips` (+ tombol *Muat Data Contoh Bandung* dari CSV).
   - **Active Bento**: Tampilan bento 3 kolom di desktop dan versi mobile-native di layar kecil (Hero kota, cuaca frosted orb, porsi pengeluaran, split bill, kurva pengeluaran harian, peta rute Leaflet, hotel terpilih lengkap dengan tipe kamar `Standard`/`Superior`/`Deluxe Room` dan fasilitas per tipe kamar, tiket transport antar kota dengan satuan `Tiket` vs `Armada`, timeline harian interaktif, dan kartu gelap `Trip Selesai`).
4. **Discover (`/discover`)**: Peta destinasi interaktif berbasis **Leaflet + OpenStreetMap** (dengan switcher gaya peta `OSM` / `Bersih` / `Satelit`), pencarian lokasi bebas via OpenStreetMap Nominatim (`/api/geocode`), label sumber `Dataset CSV` vs `Estimasi Luar CSV`, klik langsung di peta untuk menambah titik kustom, filter kategori, harga tiket, durasi, opsi sewa kendaraan, dan tombol *Jadikan Tujuan Trip*.
5. **Profile (`/profile`)**: Halaman khusus profil, warna avatar, bio singkat, ringkasan statistik riil lokal (`Aktif`, `Draft`, `Arsip`), preferensi awal perjalanan (default kota asal, jumlah anggota, budget, fasilitas favorit), reset data lokal, dan tombol **Keluar dari Akun**.
6. **Your Trips (`/trips`)**:
   - **Search & Kebutuhan**: Pilih kota asal (`Bogor`, `Jakarta`, `Tangerang`, atau otomatis), cari destinasi, preferensi opsional transport/hotel, dan fasilitas sesuai CSV (`Amenities`, `WiFi Gratis`, `AC`, `Sarapan`). Mendukung **Simpan sebagai Draft** dan **Hapus Draft**.
   - **Compare 3 Plan (`Plan A`, `B`, `C`)**: Perbandingan otomatis `Superior Room` (A), `Standard Room` (B - hemat), dan `Deluxe Room` (C - eksplorasi) lengkap dengan toggle **sewa kendaraan wisata opsional**.
   - **Rincian Akhir & Split Bill**: Pembagian biaya rata atau nominal kustom per anggota, status lunas, dan salin ringkasan.
   - **Trip Terpilih & Opsi Tersisa**: Saat kembali ke `/trips` dengan trip aktif, 2 opsi plan lain tetap tersimpan dan bisa diaktifkan kapan saja.
7. **Archive (`/archive`)**: Riwayat trip yang sudah diarsipkan dari Dashboard lengkap dengan detail biaya, tipe kamar, satuan transport, duplikasi rencana baru, dan hapus arsip.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk pengecekan kualitas kode:

```bash
npm run typecheck
npm run lint
npm run build
```

## Integrasi Dataset CSV (`dataset/*.csv`)

Aplikasi membaca seluruh 5 file CSV di folder `dataset/` secara server-side lewat **`src/lib/csv-dataset.ts`** (dipanggil dari `src/app/layout.tsx` dan `src/app/api/auth/login/route.ts`):

- `Destinasi_cleaned.csv`: Kota **Bandung** (`Trans Studio Bandung`, `Museum Gedung Sate`), **Bali** (`Pantai Pandawa`, `Pura Tanah Lot`), dan **Malang** (`Museum Brawijaya`, `Coban Rondo`). Typo `Transtudio Bandung` sudah dirapikan menjadi `Trans Studio Bandung` serta dilengkapi kolom `kategori,durasi_jam,lat,lng,deskripsi,sewa_label,sewa_harga,sewa_kapasitas,sewa_satuan` untuk kebutuhan peta Leaflet dan toggle sewa opsional.
- `Hotel_cleaned.csv`: 6 hotel x 3 varian kamar (`Standard Room`, `Superior Room`, `Deluxe Room`).
- `Fasilitas_cleaned.csv`: Skema fasilitas (`amenities`, `wifi`, `pendingin_ruangan` -> `ac`, `breakfast`, dan `tipe_kasur`) di-join per tipe kamar (disinkronkan dengan `FACILITY_OPTIONS` di `src/data/mock-dataset.ts`).
- `Transportasi_cleaned.csv`: Transport antar kota dari `Bogor` (`Mobil`, dihitung per armada maks 5 orang), `Jakarta` (`Pesawat`, dihitung per orang), dan `Tangerang` (`Kereta`, dihitung per orang).
- `Pengguna_cleaned.csv`: Akun dummy login (`HadiKS`, `dindaM`, `kijangS`, `BurhanJH`, `ilhamSidik`) yang divalidasi hanya di server (`POST /api/auth/login`).

Pencarian kota di luar 3 kota CSV tetap didukung via OpenStreetMap Nominatim (`/api/geocode`) dengan estimasi fallback di `src/lib/dynamic-city.ts` dan diberi label `Estimasi Luar CSV` pada halaman Discover.

## Keterangan Aset Foto

Foto destinasi dan hotel lokal berada di `public/images/` (bersumber dari Wikimedia Commons):
- `jogja-hero.jpg`: Prambanan & Gunung Merapi
- `hotel-pool.jpg`: Kolam resort tropis
- `jogja-coast.jpg`: Pantai Indrayanti, Gunungkidul
- `bali-coast.jpg`: Pantai Kelingking, Nusa Penida
- `bandung.jpg`: Gedung Sate, Bandung
- `bromo.jpg`: Sunrise Kaldera Bromo
- `surabaya.jpg`: Jembatan Suramadu, Surabaya

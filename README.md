# BPJS Stock Opname Dashboard (September 2026)

Dashboard interaktif untuk monitoring dan rekonsiliasi **Stock Opname Alat Tulis Kantor, Barang Cetakan, Meterai, dan Consumable** periode per 30 September 2026 (KC Surabaya).

Aplikasi dibangun menggunakan:
- **Frontend**: Next.js 16 (App Router, Turbopack, React 19, Tailwind CSS v4, Lucide Icons)
- **Backend**: Express.js 5 + TypeScript + tsx
- **Database**: MySQL 8 (`bpjs` database)
- **Dataset**: `N13_stock_opname_september_2026.xlsx` (Sheet 1 & Sheet 2)

---

## 📊 Ringkasan Data Stock Opname (September 2026)

| Metrik | Nilai Rupiah (Rp) | Kuantitas (Unit) |
|---|---|---|
| **Saldo Awal (31 Agust 2026)** | Rp 25.203.450,40 | 1.316 Unit |
| **Penambahan (September 2026)** | Rp 15.781.996,00 | +438 Unit |
| **Pemakaian (September 2026)** | Rp 10.707.764,00 | -362 Unit |
| **Saldo Akhir (30 Sept 2026)** | **Rp 37.856.483,90** | **1.356 Unit** |
| **Net Growth Aset** | **+Rp 12.653.033,50 (+50.2%)** | **+40 Unit Net** |

### Distribusi Kategori:
1. **Barang Cetakan (02)**: Rp 22.080.555,00 (58,3%) • 92 SKU
2. **Consumable (03)**: Rp 10.638.066,00 (28,1%) • 74 SKU
3. **Alat Tulis Kantor / ATK (01)**: Rp 3.297.862,90 (8,7%) • 187 SKU
4. **Meterai (04)**: Rp 1.840.000,00 (4,9%) • 1 SKU

### Temuan Audit & Rekonsiliasi (Sheet 1):
- **1 Item Selisih Fisik Terdeteksi**: `Map File A4 putih` (ATK no. 116).
  - Masuk pengadaan 36 Buah (Rp 111.888).
  - Pemakaian tercatat 0.
  - Perhitungan matematis: 36 Buah, namun fisik gudang tercatat 0 (Selisih -36 Buah).
- **27 Item Fluktuasi Harga Pembelian**: Perbedaan harga beli pengadaan baru dibanding saldo awal.
- **Kalkulator DPP & PPN 12% (Sheet 2)**: Fitur konversi perhitungan DPP faktor `11/12` dan tarif PPN `12%`.

### Pengesahan Dokumen:
- **Lokasi & Tanggal**: Surabaya, 30 September 2026
- **Mengetahui**: Muhammad Zulkarnaen (Kepala)
- **Menyetujui**: Agus Ismantoro (Kabid Pengendalian Operasional)
- **Pembuat**: Kimon Budi Laksana Putra (Penata Operasional Cabang)

---

## 🚀 Instalasi cepat (Ubuntu/Debian)

Jalankan dari root repository. Installer membutuhkan akses root, memasang MariaDB dan Node.js 22 LTS, membuat database serta user aplikasi khusus, memuat schema/data awal tanpa menghapus data yang sudah ada, lalu meng-install dan build backend/frontend.

```bash
sudo ./install.sh
```

Installer membuat `backend/.env` dengan password DB dan secret JWT acak jika file tersebut belum ada. File ini tidak boleh dibagikan atau di-commit. Template tersedia di `backend/.env.example`.

### Membuat atau mengubah login admin

Jalankan dari direktori backend. Script interaktif ini dapat membuat akun admin atau mengubah username, nama tampilan, dan password akun yang sudah ada. Password dimasukkan tanpa ditampilkan dan minimal 12 karakter.

```bash
cd backend
npm run admin:user
```

Pastikan MariaDB berjalan dan `backend/.env` sudah dikonfigurasi. Untuk mengubah akun, masukkan username yang saat ini digunakan; biarkan username atau nama tampilan kosong untuk mempertahankan nilainya.

Atau buat/perbarui login admin tanpa interaktif (password acak bila tidak diberikan):

```bash
./generate-admin-login.sh
ADMIN_USERNAME=admin ADMIN_PASSWORD='password-panjang-anda' ./generate-admin-login.sh
```

Jalankan / hentikan kedua aplikasi bersama-sama:

```bash
./run.sh start          # mulai backend (5000) dan frontend (3000)
./run.sh status         # lihat status proses
./run.sh restart        # restart keduanya
./run.sh stop           # hentikan keduanya
# Atau override: ./run.sh start <frontend_port> <backend_port>
```

Kedua port wajib diisi: port frontend dulu, lalu port backend. Port backend dipakai frontend untuk meneruskan `/api/*`.

Aplikasi tersedia di `http://localhost:3000`; API backend di `http://127.0.0.1:5000/api/health`. Log dan PID runtime disimpan di `.run/` (diabaikan Git). Skrip ini berjalan di foreground proses terpisah; untuk lingkungan produksi, kelola proses dengan supervisor/systemd.

### Instalasi manual

- Node.js 22 LTS dan MariaDB.
- Buat `backend/.env` dari `backend/.env.example`, lalu isi password DB dan secret JWT yang kuat.
- Buat database dan tabel menggunakan `backend/init.sql`, lalu muat data inventaris awal dari `backend/seed_data.sql`.
- `cd backend && npm ci && npm run build && npm start`.
- `cd frontend && npm ci && npm run build && PORT=3000 npm start`.

Frontend meneruskan `/api/*` ke backend di `127.0.0.1:5000` saat dijalankan melalui `run.sh`. Untuk menjalankan manual dengan port backend lain, ubah destination rewrite di `frontend/next.config.ts` lalu build ulang.

---

## 🛠️ Endpoint REST API Backend

| Endpoint | Method | Deskripsi |
|---|---|---|
| `/api/health` | GET | Healthcheck status layanan |
| `/api/overview` | GET | Total finansial, kuantitas, ringkasan pergerakan |
| `/api/categories` | GET | Rincian per 4 kategori (ATK, Cetakan, Consumable, Meterai) |
| `/api/analytics/top-items` | GET | Top 10 pemakaian tertinggi, aset terbesar, dan penambahan |
| `/api/discrepancies` | GET | Daftar item yang memiliki selisih fisik vs buku |
| `/api/price-changes` | GET | Daftar 27 item yang mengalami perubahan harga beli |
| `/api/items` | GET | Master data inventory (search, category, status, sort, pagination) |
| `/api/items/:id` | GET | Detail rincian mutasi 1 item barang |
| `/api/metadata` | GET | Informasi dokumen dan nama pejabat penandatangan |
| `/api/tax-calculator` | POST | Kalkulator DPP (11/12) dan PPN 12% sesuai Sheet 2 |

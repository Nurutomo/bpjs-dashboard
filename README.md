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

## 🚀 Cara Menjalankan Aplikasi

### 1. Prasyarat
- Node.js >= 18.x
- MySQL 8.x berjalan di localhost (port 3306)

### 2. Backend (Express.js)
```bash
cd backend

# Buat file backend/.env dan isi variabel berikut (jangan di-commit):
# MYSQL_HOST=localhost
# MYSQL_USER=root
# MYSQL_PASSWORD=<password-mysql-anda>
# MYSQL_DATABASE=bpjs
# PORT=5000
# JWT_SECRET=<secret-acak-panjang-anda>

# Menjalankan Database Seeder (jika ingin populate ulang data):
npm run seed

# Menjalankan server Express (port 5000):
npm run dev
# atau
npm start
```

### 3. Frontend (Next.js)
```bash
cd frontend

# Install dependencies jika belum:
npm install

# Build & Start Next.js:
npm run build
npm start

# Atau mode development:
npm run dev
```

Buka browser di: [http://localhost:3000](http://localhost:3000)
(Next.js secara otomatis merewrite panggilan `/api/*` ke backend `http://localhost:5000/api/*`).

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

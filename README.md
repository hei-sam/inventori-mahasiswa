# Inventori Mahasiswa

Aplikasi inventori mikro berbasis Node.js dan HTML/CSS/JavaScript. Proyek ini memenuhi tugas fundamental pemrograman, REST API, penanganan error, Git, dan Docker.

## Fitur teknis

- Variabel, tipe data, operator, percabangan (`if`, `switch`), dan perulangan (`for...of`).
- Array, Object, class, method, dan function modular.
- Encapsulation menggunakan private fields (`#id`, `#name`, dst.).
- Inheritance melalui `DurableProduct extends Product` dan polymorphism pada `getStockStatus()`.
- REST API dengan JSON dan status HTTP 200, 201, 400, 404, 422, dan 500.
- Frontend dengan `try/catch` saat memanggil API.
- Dockerfile dan Docker Compose.

## Menjalankan lokal

```bash
cd tugas-mahasiswa
npm start
```

Buka <http://localhost:3000>. Jalankan pengujian:

```bash
npm test
```

## Menjalankan Docker

```bash
docker compose up --build
```

Buka <http://localhost:3000>.

## Endpoint API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/health` | Cek status server |
| GET | `/api/items` | Ambil daftar produk dan ringkasan |
| POST | `/api/items` | Tambah produk |
| PATCH | `/api/items/:id` | Perbarui stok atau harga |
| DELETE | `/api/items/:id` | Hapus produk |

## Contoh POST

```bash
curl -X POST http://localhost:3000/api/items \
  -H "Content-Type: application/json" \
  -d '{"name":"SSD 1TB","category":"Elektronik","stock":5,"price":1200000,"warranty":"2 tahun"}'
```

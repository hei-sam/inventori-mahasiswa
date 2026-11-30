// http menyediakan server dan pemrosesan permintaan HTTP bawaan Node.js.
const http = require('http');
// fs membaca berkas antarmuka dari sistem file.
const fs = require('fs');
// path membantu membentuk lokasi berkas secara aman lintas sistem operasi.
const path = require('path');
// InventoryStore menyediakan lapisan logika penyimpanan dan manipulasi data.
const InventoryStore = require('./store');

// Objek store menjadi struktur penyimpanan tunggal selama server berjalan.
const store = new InventoryStore();
// publicDir menyimpan lokasi direktori aset front-end.
const publicDir = path.join(__dirname, 'public');

// Mengirim respons HTTP dalam format JSON beserta status dan header yang sesuai.
function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

// Membaca isi permintaan, menggabungkan potongan data, lalu mengonversinya menjadi objek JavaScript.
function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = ''; // Menampung teks JSON yang diterima bertahap.
    req.on('data', (chunk) => {
      body += chunk;
      // Membatasi ukuran payload untuk mencegah permintaan terlalu besar.
      if (body.length > 1_000_000) {
        reject(new RangeError('Ukuran data terlalu besar'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new SyntaxError('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

// Menyajikan berkas HTML, CSS, dan JavaScript statis dari direktori public.
function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost'); // Menguraikan URL permintaan.
  // Merutekan akar situs ke index.html dan membersihkan slash awal.
  const requested = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  // Normalisasi path serta blokir navigasi keluar dari direktori public.
  const safePath = path.normalize(requested).replace(/^([.][.][/\\])+/, '');
  const filePath = path.join(publicDir, safePath);

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 - Berkas tidak ditemukan');
      return;
    }

    // Memilih tipe konten berdasarkan ekstensi berkas.
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' };
    res.writeHead(200, { 'Content-Type': types[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

// Callback server utama menangani semua permintaan, lalu memilih rute API atau berkas statis.
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  // Permintaan tanpa awalan /api/ dianggap permintaan aset situs.
  if (url.pathname.startsWith('/api/') === false) {
    serveStatic(req, res);
    return;
  }

  try {
    // Endpoint pemeriksaan bahwa layanan server masih aktif.
    if (url.pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, service: 'Inventori Mahasiswa' });
      return;
    }

    // GET koleksi mengembalikan seluruh produk dan ringkasan inventori.
    if (url.pathname === '/api/items' && req.method === 'GET') {
      sendJson(res, 200, { data: store.all(), summary: store.summary() });
      return;
    }

    // POST membuat objek produk baru pada store.
    if (url.pathname === '/api/items' && req.method === 'POST') {
      const item = store.create(await readJson(req));
      sendJson(res, 201, { message: 'Produk berhasil ditambahkan', data: item.toJSON() });
      return;
    }

    // Ekspresi reguler mengenali route item tunggal beserta ID numeriknya.
    const itemMatch = url.pathname.match(/^\/api\/items\/(\d+)$/);
    if (itemMatch) {
      const id = Number(itemMatch[1]); // Mengubah bagian ID dari teks menjadi angka.

      // Switch memilih operasi berdasarkan method HTTP PATCH atau DELETE.
      switch (req.method) {
        case 'PATCH': {
          const item = store.update(id, await readJson(req));
          if (!item) {
            sendJson(res, 404, { error: 'Produk tidak ditemukan' });
            break;
          }
          sendJson(res, 200, { message: 'Produk berhasil diperbarui', data: item.toJSON() });
          break;
        }
        case 'DELETE': {
          if (!store.remove(id)) {
            sendJson(res, 404, { error: 'Produk tidak ditemukan' });
            break;
          }
          sendJson(res, 200, { message: 'Produk berhasil dihapus' });
          break;
        }
        // Method selain PATCH dan DELETE ditolak.
        default:
          sendJson(res, 405, { error: 'Method tidak didukung' });
      }
      return;
    }

    // Jika tidak ada pola route yang cocok, endpoint dinyatakan tidak ditemukan.
    sendJson(res, 404, { error: 'Endpoint tidak ditemukan' });
  } catch (error) {
    // Memetakan jenis exception validasi dan parsing ke status HTTP yang tepat.
    if (error instanceof SyntaxError) sendJson(res, 400, { error: error.message });
    else if (error instanceof TypeError || error instanceof RangeError) sendJson(res, 422, { error: error.message });
    else {
      console.error(error);
      sendJson(res, 500, { error: 'Terjadi kesalahan pada server' });
    }
  }
});

// Menggunakan PORT lingkungan atau 3000 sebagai port default.
const port = Number(process.env.PORT) || 3000;
// Membuka server pada semua antarmuka jaringan dan mencetak alamat lokal.
server.listen(port, '0.0.0.0', () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});

const http = require('http');
const fs = require('fs');
const path = require('path');
const InventoryStore = require('./store');

const store = new InventoryStore();
const publicDir = path.join(__dirname, 'public');

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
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

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const requested = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const safePath = path.normalize(requested).replace(/^([.][.][/\\])+/, '');
  const filePath = path.join(publicDir, safePath);

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 - Berkas tidak ditemukan');
      return;
    }

    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' };
    res.writeHead(200, { 'Content-Type': types[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname.startsWith('/api/') === false) {
    serveStatic(req, res);
    return;
  }

  try {
    if (url.pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, service: 'Inventori Mahasiswa' });
      return;
    }

    if (url.pathname === '/api/items' && req.method === 'GET') {
      sendJson(res, 200, { data: store.all(), summary: store.summary() });
      return;
    }

    if (url.pathname === '/api/items' && req.method === 'POST') {
      const item = store.create(await readJson(req));
      sendJson(res, 201, { message: 'Produk berhasil ditambahkan', data: item.toJSON() });
      return;
    }

    const itemMatch = url.pathname.match(/^\/api\/items\/(\d+)$/);
    if (itemMatch) {
      const id = Number(itemMatch[1]);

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
        default:
          sendJson(res, 405, { error: 'Method tidak didukung' });
      }
      return;
    }

    sendJson(res, 404, { error: 'Endpoint tidak ditemukan' });
  } catch (error) {
    if (error instanceof SyntaxError) sendJson(res, 400, { error: error.message });
    else if (error instanceof TypeError || error instanceof RangeError) sendJson(res, 422, { error: error.message });
    else {
      console.error(error);
      sendJson(res, 500, { error: 'Terjadi kesalahan pada server' });
    }
  }
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, '0.0.0.0', () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});

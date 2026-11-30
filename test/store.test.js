// Mengimpor runner test bawaan Node.js dan pustaka assertion ketat.
const test = require('node:test');
const assert = require('node:assert/strict');
// Mengimpor class yang diuji untuk membuat instance InventoriStore.
const InventoryStore = require('../src/store');

// Test integrasi operasi tambah dan hapus pada struktur data store.
test('tambah dan hapus produk', () => {
  const store = new InventoryStore(); // Fixture store baru berisi tiga data awal.
  const item = store.create({ name: 'Printer', category: 'Elektronik', stock: 3, price: 900000 });
  assert.equal(item.name, 'Printer'); // Memastikan nama hasil pembuatan benar.
  assert.equal(store.all().length, 4); // Array bertambah satu menjadi empat item.
  assert.equal(store.remove(item.id), true); // Penghapusan melalui ID harus berhasil.
  assert.equal(store.all().length, 3); // Array kembali berisi tiga item awal.
});

// Test penolakan input yang melanggar aturan validasi model/store.
test('validasi input stok dan harga', () => {
  const store = new InventoryStore();
  // Nama kosong harus menimbulkan TypeError dengan pesan wajib diisi.
  assert.throws(() => store.create({ name: '', category: 'Elektronik', stock: 1, price: 1000 }), /wajib diisi/);
  // Stok negatif harus menimbulkan RangeError dengan pesan tidak negatif.
  assert.throws(() => store.create({ name: 'Produk', category: 'Elektronik', stock: -1, price: 1000 }), /tidak negatif/);
});

// Test penghitungan ringkasan dari nilai stok dan objek produk awal.
test('ringkasan inventori', () => {
  const store = new InventoryStore();
  const summary = store.summary(); // Variabel menampung struktur data ringkasan.
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.outOfStock, 1);
  assert.equal(summary.available, 2);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const InventoryStore = require('../src/store');

test('tambah dan hapus produk', () => {
  const store = new InventoryStore();
  const item = store.create({ name: 'Printer', category: 'Elektronik', stock: 3, price: 900000 });
  assert.equal(item.name, 'Printer');
  assert.equal(store.all().length, 4);
  assert.equal(store.remove(item.id), true);
  assert.equal(store.all().length, 3);
});

test('validasi input stok dan harga', () => {
  const store = new InventoryStore();
  assert.throws(() => store.create({ name: '', category: 'Elektronik', stock: 1, price: 1000 }), /wajib diisi/);
  assert.throws(() => store.create({ name: 'Produk', category: 'Elektronik', stock: -1, price: 1000 }), /tidak negatif/);
});

test('ringkasan inventori', () => {
  const store = new InventoryStore();
  const summary = store.summary();
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.outOfStock, 1);
  assert.equal(summary.available, 2);
});

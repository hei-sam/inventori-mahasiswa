const { Product, DurableProduct } = require('./models');

class InventoryStore {
  constructor() {
    this.items = [
      new DurableProduct({ id: 1, name: 'Keyboard Mekanis', category: 'Elektronik', stock: 8, price: 450000, warranty: '1 tahun' }),
      new Product({ id: 2, name: 'Mouse Wireless', category: 'Elektronik', stock: 4, price: 150000 }),
      new Product({ id: 3, name: 'Kabel USB-C', category: 'Aksesori', stock: 0, price: 55000 })
    ];
  }

  all() {
    return this.items.map((item) => item.toJSON());
  }

  find(id) {
    return this.items.find((item) => item.id === id);
  }

  create(input) {
    const name = String(input.name ?? '').trim();
    const category = String(input.category ?? '').trim();
    const stock = Number(input.stock);
    const price = Number(input.price);

    if (!name || !category) throw new TypeError('Nama dan kategori wajib diisi');
    if (!Number.isInteger(stock) || stock < 0) throw new RangeError('Stok harus bilangan bulat tidak negatif');
    if (!Number.isFinite(price) || price < 0) throw new RangeError('Harga harus angka tidak negatif');

    const id = this.items.length ? Math.max(...this.items.map((item) => item.id)) + 1 : 1;
    const item = category.toLowerCase() === 'elektronik'
      ? new DurableProduct({ id, name, category, stock, price, warranty: input.warranty || 'Tidak ada' })
      : new Product({ id, name, category, stock, price });

    this.items.push(item);
    return item;
  }

  update(id, input) {
    const item = this.find(id);
    if (!item) return null;

    if (input.name !== undefined) item.setName(String(input.name));
    if (input.category !== undefined) item.setCategory(String(input.category));
    if (input.stock !== undefined) item.setStock(Number(input.stock));
    if (input.price !== undefined) item.setPrice(Number(input.price));
    if (input.warranty !== undefined && 'warranty' in item) {
      item.warranty = String(input.warranty).trim() || 'Tidak ada';
    }
    return item;
  }

  remove(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }

  summary() {
    let available = 0;
    let outOfStock = 0;
    let totalValue = 0;

    for (const item of this.items) {
      if (item.stock === 0) outOfStock += 1;
      else available += 1;
      totalValue += item.stock * item.price;
    }

    return { totalItems: this.items.length, available, outOfStock, totalValue };
  }
}

module.exports = InventoryStore;

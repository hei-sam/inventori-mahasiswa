class Product {
  #id;
  #name;
  #category;
  #stock;
  #price;

  constructor({ id, name, category, stock, price }) {
    this.#id = id;
    this.#name = name;
    this.#category = category;
    this.#stock = stock;
    this.#price = price;
  }

  get id() { return this.#id; }
  get name() { return this.#name; }
  get category() { return this.#category; }
  get stock() { return this.#stock; }
  get price() { return this.#price; }

  setStock(stock) {
    if (!Number.isInteger(stock) || stock < 0) {
      throw new RangeError('Stok harus berupa bilangan bulat tidak negatif');
    }
    this.#stock = stock;
  }

  setPrice(price) {
    if (!Number.isFinite(price) || price < 0) {
      throw new RangeError('Harga harus berupa angka tidak negatif');
    }
    this.#price = price;
  }

  setName(name) {
    if (typeof name !== 'string' || !name.trim()) throw new TypeError('Nama produk tidak boleh kosong');
    this.#name = name.trim();
  }

  setCategory(category) {
    if (typeof category !== 'string' || !category.trim()) throw new TypeError('Kategori tidak boleh kosong');
    this.#category = category.trim();
  }

  getStockStatus() {
    if (this.#stock === 0) return 'Habis';
    if (this.#stock <= 5) return 'Menipis';
    return 'Tersedia';
  }

  toJSON() {
    return {
      id: this.#id,
      name: this.#name,
      category: this.#category,
      stock: this.#stock,
      price: this.#price,
      status: this.getStockStatus()
    };
  }
}

class DurableProduct extends Product {
  constructor(data) {
    super(data);
    this.warranty = data.warranty ?? 'Tidak ada';
  }

  getStockStatus() {
    return this.stock <= 2 ? 'Kritis' : super.getStockStatus();
  }

  toJSON() {
    return { ...super.toJSON(), warranty: this.warranty };
  }
}

module.exports = { Product, DurableProduct };

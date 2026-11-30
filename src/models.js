// Class Product adalah blueprint atau cetakan objek produk.
// Semua atribut data utama disimpan sebagai field privat untuk menerapkan enkapsulasi OOP.
class Product {
  #id;       // Identitas unik produk; hanya dapat dibaca melalui getter.
  #name;     // Nama produk yang disimpan dalam objek.
  #category; // Kategori produk.
  #stock;    // Jumlah stok; diubah hanya melalui setStock agar tetap valid.
  #price;    // Harga satuan produk; diubah hanya melalui setPrice agar tetap valid.

  // Constructor dijalankan saat objek Product dibuat dan mengisi data awal.
  constructor({ id, name, category, stock, price }) {
    this.#id = id;
    this.#name = name;
    this.#category = category;
    this.#stock = stock;
    this.#price = price;
  }

  // Getter menyediakan akses baca aman kepada atribut yang bersifat privat.
  get id() { return this.#id; }
  get name() { return this.#name; }
  get category() { return this.#category; }
  get stock() { return this.#stock; }
  get price() { return this.#price; }

  // Setter stok memvalidasi agar stok selalu berupa bilangan bulat tidak negatif.
  setStock(stock) {
    if (!Number.isInteger(stock) || stock < 0) {
      throw new RangeError('Stok harus berupa bilangan bulat tidak negatif');
    }
    this.#stock = stock;
  }

  // Setter harga memvalidasi agar harga selalu berupa angka yang tidak negatif.
  setPrice(price) {
    if (!Number.isFinite(price) || price < 0) {
      throw new RangeError('Harga harus berupa angka tidak negatif');
    }
    this.#price = price;
  }

  // Setter nama memastikan nama produk berupa teks yang tidak kosong.
  setName(name) {
    if (typeof name !== 'string' || !name.trim()) throw new TypeError('Nama produk tidak boleh kosong');
    this.#name = name.trim();
  }

  // Setter kategori memastikan kategori produk berupa teks yang tidak kosong.
  setCategory(category) {
    if (typeof category !== 'string' || !category.trim()) throw new TypeError('Kategori tidak boleh kosong');
    this.#category = category.trim();
  }

  // Menghitung status stok berdasarkan jumlah persediaan produk.
  getStockStatus() {
    if (this.#stock === 0) return 'Habis';
    if (this.#stock <= 5) return 'Menipis';
    return 'Tersedia';
  }

  // Mengubah objek menjadi objek data biasa agar dapat dikirim sebagai respons JSON.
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

// DurableProduct adalah subclass yang mewarisi seluruh sifat dan perilaku Product.
// Class ini menambahkan garansi dan override untuk status stok kritis.
class DurableProduct extends Product {
  // Constructor subclass menerima data dan memanggil constructor induk melalui super.
  constructor(data) {
    super(data);
    this.warranty = data.warranty ?? 'Tidak ada';
  }

  // Override method: perilaku status ditambah aturan khusus untuk stok kurang dari atau sama dengan 2.
  getStockStatus() {
    return this.stock <= 2 ? 'Kritis' : super.getStockStatus();
  }

  // Override method: menambah data garansi ke data JSON yang diwariskan dari Product.
  toJSON() {
    return { ...super.toJSON(), warranty: this.warranty };
  }
}

// Mengekspor class agar dapat digunakan sebagai dependensi oleh store dan server.
module.exports = { Product, DurableProduct };

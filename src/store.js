// Mengimpor class model untuk penerapan pewarisan dan pembuatan objek produk.
const { Product, DurableProduct } = require('./models');

// InventoryStore bertindak sebagai lapisan penyimpanan dan mengelola operasi CRUD inventori.
class InventoryStore {
  // Constructor menginisialisasi array sebagai struktur data penyimpanan produk.
  constructor() {
    this.items = [
      new DurableProduct({ id: 1, name: 'Keyboard Mekanis', category: 'Elektronik', stock: 8, price: 450000, warranty: '1 tahun' }),
      new Product({ id: 2, name: 'Mouse Wireless', category: 'Elektronik', stock: 4, price: 150000 }),
      new Product({ id: 3, name: 'Kabel USB-C', category: 'Aksesori', stock: 0, price: 55000 })
    ];
  }

  // Mengubah setiap objek menjadi data JSON melalui map dan method toJSON.
  all() {
    return this.items.map((item) => item.toJSON());
  }

  // Mencari satu produk berdasarkan ID menggunakan pencarian pada array.
  find(id) {
    return this.items.find((item) => item.id === id);
  }

  // Membuat produk baru setelah melakukan normalisasi dan validasi input.
  create(input) {
    const name = String(input.name ?? '').trim();       // Variabel nama hasil konversi dan penghilangan spasi.
    const category = String(input.category ?? '').trim(); // Variabel kategori hasil normalisasi.
    const stock = Number(input.stock);                  // Variabel stok hasil konversi ke angka.
    const price = Number(input.price);                  // Variabel harga hasil konversi ke angka.

    // Memblokir pembuatan objek jika nama atau kategori kosong.
    if (!name || !category) throw new TypeError('Nama dan kategori wajib diisi');
    // Memastikan stok bilangan bulat tidak negatif.
    if (!Number.isInteger(stock) || stock < 0) throw new RangeError('Stok harus bilangan bulat tidak negatif');
    // Memastikan harga berupa angka tidak negatif.
    if (!Number.isFinite(price) || price < 0) throw new RangeError('Harga harus angka tidak negatif');

    // Mencari ID terbesar pada array lalu menambah satu untuk ID baru.
    const id = this.items.length ? Math.max(...this.items.map((item) => item.id)) + 1 : 1;
    // Polimorfisme/perbedaan objek: elektronik dibuat sebagai DurableProduct, sisanya sebagai Product.
    const item = category.toLowerCase() === 'elektronik'
      ? new DurableProduct({ id, name, category, stock, price, warranty: input.warranty || 'Tidak ada' })
      : new Product({ id, name, category, stock, price });

    // Menambahkan objek baru ke akhir struktur data array.
    this.items.push(item);
    return item;
  }

  // Memperbarui atribut produk hanya jika field tersebut dikirim oleh pemanggil.
  update(id, input) {
    const item = this.find(id); // Mengambil referensi objek berdasarkan ID.
    if (!item) return null;      // Mengembalikan null jika data tidak ditemukan.

    if (input.name !== undefined) item.setName(String(input.name));
    if (input.category !== undefined) item.setCategory(String(input.category));
    if (input.stock !== undefined) item.setStock(Number(input.stock));
    if (input.price !== undefined) item.setPrice(Number(input.price));
    // Garansi hanya diperbarui untuk objek yang memiliki atribut tersebut.
    if (input.warranty !== undefined && 'warranty' in item) {
      item.warranty = String(input.warranty).trim() || 'Tidak ada';
    }
    return item;
  }

  // Menghapus produk dengan mencari indeks lalu memakai splice untuk mengeluarkannya dari array.
  remove(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }

  // Menghitung ringkasan inventori dari seluruh item dalam array.
  summary() {
    let available = 0;   // Jumlah produk yang masih tersedia.
    let outOfStock = 0;  // Jumlah produk yang stoknya habis.
    let totalValue = 0;  // Nilai total persediaan berdasarkan stok dikali harga.

    // Iterasi array untuk memperbarui variabel ringkasan.
    for (const item of this.items) {
      if (item.stock === 0) outOfStock += 1;
      else available += 1;
      totalValue += item.stock * item.price;
    }

    // Mengembalikan struktur data objek berisi ringkasan inventori.
    return { totalItems: this.items.length, available, outOfStock, totalValue };
  }
}

// Mengekspor class store agar dapat dipakai oleh server HTTP.
module.exports = InventoryStore;

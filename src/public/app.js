// Referensi elemen DOM disimpan agar script dapat mengubah tampilan tanpa mencari ulang setiap saat.
const form = document.querySelector('#productForm');
const formTitle = document.querySelector('#formTitle');
const submitButton = document.querySelector('#submitButton');
const cancelButton = document.querySelector('#cancelButton');
const formMessage = document.querySelector('#formMessage');
const table = document.querySelector('#productTable');
const apiStatus = document.querySelector('#apiStatus');

// State frontend menyimpan mode pengeditan dan salinan data tabel saat ini.
let editingId = null; // Null berarti mode tambah; angka berarti sedang mengedit produk tersebut.
let products = [];     // Array berisi hasil produk terakhir dari API.

// Intl.NumberFormat membuat formatter mata uang Rupiah untuk ditampilkan ke pengguna.
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

// Membungkus fetch agar semua pemanggilan API memiliki header JSON dan penanganan error konsisten.
async function apiRequest(url, options = {}) {
  try {
    // Spread operator menggabungkan opsi pemanggil dengan opsi bawaan fetch.
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    const body = await response.json(); // Mengonversi respons JSON menjadi objek JavaScript.
    if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
    return body;
  } catch (error) {
    throw error instanceof Error ? error : new Error('Tidak dapat menghubungi API');
  }
}

// Mengubah teks dan class indikator status API.
function setStatus(text, state) {
  apiStatus.textContent = text;
  apiStatus.className = `status ${state}`;
}

// Memanggil endpoint kesehatan untuk memastikan API siap digunakan.
async function checkHealth() {
  try {
    await apiRequest('/api/health');
    setStatus('API online', 'online');
  } catch (error) {
    setStatus(`API offline: ${error.message}`, 'offline');
  }
}

// Mengembalikan formulir ke mode tambah dan membersihkan nilai edit.
function resetForm() {
  editingId = null;
  form.reset();
  form.elements.stock.value = 0;
  form.elements.price.value = 0;
  formTitle.textContent = 'Tambah Produk';
  submitButton.textContent = 'Simpan Produk';
  cancelButton.hidden = true;
}

// Mengambil data inventori, memperbarui ringkasan, lalu merender baris tabel secara dinamis.
async function loadProducts() {
  try {
    const response = await apiRequest('/api/items');
    products = response.data; // Menyimpan daftar agar tombol Edit dapat menemukan data produk.

    // Menulis ringkasan numerik ke elemen DOM yang terpisah.
    document.querySelector('#totalItems').textContent = response.summary.totalItems;
    document.querySelector('#available').textContent = response.summary.available;
    document.querySelector('#outOfStock').textContent = response.summary.outOfStock;
    document.querySelector('#totalValue').textContent = rupiah.format(response.summary.totalValue);

    // Menangani kondisi data kosong dengan satu baris pemberitahuan.
    if (products.length === 0) {
      table.innerHTML = '<tr><td colspan="6">Belum ada produk.</td></tr>';
      return;
    }

    // map mengubah setiap objek item menjadi string HTML baris tabel.
    table.innerHTML = products.map((item) => {
      const badgeClass = item.status === 'Habis' ? 'danger' : item.status === 'Menipis' || item.status === 'Kritis' ? 'warning' : '';
      return `<tr>
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td>${escapeHtml(item.category)}</td>
        <td>${item.stock}</td>
        <td>${rupiah.format(item.price)}</td>
        <td><span class="badge ${badgeClass}">${escapeHtml(item.status)}</span></td>
        <td>
          <div class="actions">
            <button class="edit" data-id="${item.id}" type="button">Edit</button>
            <button class="delete" data-id="${item.id}" type="button">Hapus</button>
          </div>
        </td>
      </tr>`;
    }).join(''); // join menggabungkan semua baris array menjadi satu string HTML.
  } catch (error) {
    table.innerHTML = `<tr><td colspan="6">Gagal memuat: ${escapeHtml(error.message)}</td></tr>`;
  }
}

// Menghindari interpretasi nilai teks sebagai HTML sebelum nilai ditampilkan ke DOM.
function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value);
  return div.innerHTML;
}

// Event submit menangani dua mode: POST untuk tambah dan PATCH untuk pembaruan.
form.addEventListener('submit', async (event) => {
  event.preventDefault(); // Mencegah reload halaman bawaan formulir.
  formMessage.textContent = '';
  formMessage.className = 'message';

  // Object.fromEntries mengubah pasangan FormData menjadi objek data.
  const data = Object.fromEntries(new FormData(form));
  data.stock = Number(data.stock); // Konversi stok menjadi angka sebelum dikirim.
  data.price = Number(data.price); // Konversi harga menjadi angka sebelum dikirim.

  try {
    const isEditing = editingId !== null;
    const response = await apiRequest(isEditing ? `/api/items/${editingId}` : '/api/items', {
      method: isEditing ? 'PATCH' : 'POST',
      body: JSON.stringify(data)
    });
    resetForm();
    formMessage.textContent = response.message;
    formMessage.className = 'message success';
    await loadProducts();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

// Membatalkan mode edit dan mengembalikan formulir ke kondisi awal.
cancelButton.addEventListener('click', () => {
  resetForm();
  formMessage.textContent = '';
  formMessage.className = 'message';
});

// Event delegation menangani klik Edit dan Hapus pada satu elemen induk tabel.
table.addEventListener('click', async (event) => {
  const editButton = event.target.closest('.edit');
  const deleteButton = event.target.closest('.delete');

  // Mengisi formulir saat pengguna memilih tombol Edit.
  if (editButton) {
    const item = products.find((product) => product.id === Number(editButton.dataset.id));
    if (!item) return;

    editingId = item.id;
    form.elements.name.value = item.name;
    form.elements.category.value = item.category;
    form.elements.stock.value = item.stock;
    form.elements.price.value = item.price;
    form.elements.warranty.value = item.warranty || '';
    formTitle.textContent = 'Edit Produk';
    submitButton.textContent = 'Perbarui Produk';
    cancelButton.hidden = false;
    formMessage.textContent = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.name.focus();
    return;
  }

  // Menghapus produk setelah konfirmasi pengguna.
  if (!deleteButton) return;
  if (!window.confirm('Hapus produk ini?')) return;

  try {
    await apiRequest(`/api/items/${deleteButton.dataset.id}`, { method: 'DELETE' });
    await loadProducts();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

// Tombol segarkan memanggil ulang fungsi muat data.
document.querySelector('#refreshButton').addEventListener('click', loadProducts);

// Inisialisasi saat halaman terbuka: mengecek API lalu memuat daftar produk.
checkHealth();
loadProducts();

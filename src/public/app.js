const form = document.querySelector('#productForm');
const formTitle = document.querySelector('#formTitle');
const submitButton = document.querySelector('#submitButton');
const cancelButton = document.querySelector('#cancelButton');
const formMessage = document.querySelector('#formMessage');
const table = document.querySelector('#productTable');
const apiStatus = document.querySelector('#apiStatus');

let editingId = null;
let products = [];

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
    return body;
  } catch (error) {
    throw error instanceof Error ? error : new Error('Tidak dapat menghubungi API');
  }
}

function setStatus(text, state) {
  apiStatus.textContent = text;
  apiStatus.className = `status ${state}`;
}

async function checkHealth() {
  try {
    await apiRequest('/api/health');
    setStatus('API online', 'online');
  } catch (error) {
    setStatus(`API offline: ${error.message}`, 'offline');
  }
}

function resetForm() {
  editingId = null;
  form.reset();
  form.elements.stock.value = 0;
  form.elements.price.value = 0;
  formTitle.textContent = 'Tambah Produk';
  submitButton.textContent = 'Simpan Produk';
  cancelButton.hidden = true;
}

async function loadProducts() {
  try {
    const response = await apiRequest('/api/items');
    products = response.data;

    document.querySelector('#totalItems').textContent = response.summary.totalItems;
    document.querySelector('#available').textContent = response.summary.available;
    document.querySelector('#outOfStock').textContent = response.summary.outOfStock;
    document.querySelector('#totalValue').textContent = rupiah.format(response.summary.totalValue);

    if (products.length === 0) {
      table.innerHTML = '<tr><td colspan="6">Belum ada produk.</td></tr>';
      return;
    }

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
    }).join('');
  } catch (error) {
    table.innerHTML = `<tr><td colspan="6">Gagal memuat: ${escapeHtml(error.message)}</td></tr>`;
  }
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value);
  return div.innerHTML;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formMessage.textContent = '';
  formMessage.className = 'message';

  const data = Object.fromEntries(new FormData(form));
  data.stock = Number(data.stock);
  data.price = Number(data.price);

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

cancelButton.addEventListener('click', () => {
  resetForm();
  formMessage.textContent = '';
  formMessage.className = 'message';
});

table.addEventListener('click', async (event) => {
  const editButton = event.target.closest('.edit');
  const deleteButton = event.target.closest('.delete');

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

  if (!deleteButton) return;
  if (!window.confirm('Hapus produk ini?')) return;

  try {
    await apiRequest(`/api/items/${deleteButton.dataset.id}`, { method: 'DELETE' });
    await loadProducts();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

document.querySelector('#refreshButton').addEventListener('click', loadProducts);

checkHealth();
loadProducts();

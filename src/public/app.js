const form = document.querySelector('#productForm');
const formMessage = document.querySelector('#formMessage');
const table = document.querySelector('#productTable');
const apiStatus = document.querySelector('#apiStatus');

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

async function loadProducts() {
  try {
    const response = await apiRequest('/api/items');
    const items = response.data;

    document.querySelector('#totalItems').textContent = response.summary.totalItems;
    document.querySelector('#available').textContent = response.summary.available;
    document.querySelector('#outOfStock').textContent = response.summary.outOfStock;
    document.querySelector('#totalValue').textContent = rupiah.format(response.summary.totalValue);

    if (items.length === 0) {
      table.innerHTML = '<tr><td colspan="6">Belum ada produk.</td></tr>';
      return;
    }

    table.innerHTML = items.map((item) => {
      const badgeClass = item.status === 'Habis' ? 'danger' : item.status === 'Menipis' || item.status === 'Kritis' ? 'warning' : '';
      return `<tr>
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td>${escapeHtml(item.category)}</td>
        <td>${item.stock}</td>
        <td>${rupiah.format(item.price)}</td>
        <td><span class="badge ${badgeClass}">${escapeHtml(item.status)}</span></td>
        <td><button class="delete" data-id="${item.id}" type="button">Hapus</button></td>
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
    const response = await apiRequest('/api/items', { method: 'POST', body: JSON.stringify(data) });
    form.reset();
    form.elements.stock.value = 0;
    form.elements.price.value = 0;
    formMessage.textContent = response.message;
    formMessage.className = 'message success';
    await loadProducts();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

table.addEventListener('click', async (event) => {
  const button = event.target.closest('.delete');
  if (!button) return;
  if (!window.confirm('Hapus produk ini?')) return;

  try {
    await apiRequest(`/api/items/${button.dataset.id}`, { method: 'DELETE' });
    await loadProducts();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

document.querySelector('#refreshButton').addEventListener('click', loadProducts);

checkHealth();
loadProducts();

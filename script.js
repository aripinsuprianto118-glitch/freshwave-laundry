const STORAGE_KEYS = {
  SERVICES: 'fw_laundry_services_v1',
  ORDERS: 'fw_laundry_orders_v1',
};

const ORDER_STAGES = [
  { key: 'Diterima', desc: 'Cucian ditimbang & dicatat' },
  { key: 'Dicuci', desc: 'Proses cuci & bilas higienis' },
  { key: 'Disetrika', desc: 'Pengeringan & setrika uap' },
  { key: 'Siap Diambil', desc: 'Selesai dikemas, siap diambil' },
  { key: 'Selesai', desc: 'Telah diambil pelanggan' },
];

const DEFAULT_SERVICES = [
  { id: 'srv-1', name: 'Cuci Komplit Reguler', unit: 'kg', duration: '2 Hari', price: 7000 },
  { id: 'srv-2', name: 'Cuci Komplit Express (6 Jam)', unit: 'kg', duration: '6 Jam', price: 12000 },
  { id: 'srv-3', name: 'Cuci Kering Lipat', unit: 'kg', duration: '1-2 Hari', price: 5000 },
  { id: 'srv-4', name: 'Setrika Uap & Pewangi', unit: 'kg', duration: '1 Hari', price: 5000 },
  { id: 'srv-5', name: 'Cuci Bedcover & Selimut', unit: 'pcs', duration: '2-3 Hari', price: 25000 },
  { id: 'srv-6', name: 'Dry Clean Jas / Kebaya', unit: 'pcs', duration: '3 Hari', price: 35000 },
];

const DEFAULT_ORDERS = [
  {
    id: 'FW-2026-001',
    customerName: 'Budi Santoso',
    phone: '081234567890',
    serviceId: 'srv-1',
    serviceName: 'Cuci Komplit Reguler',
    unit: 'kg',
    pricePerUnit: 7000,
    qty: 4.5,
    total: 31500,
    paymentStatus: 'Belum Lunas',
    status: 'Dicuci',
    note: 'Pisahkan kemeja putih',
    createdAt: '2026-11-27T08:30:00',
  },
  {
    id: 'FW-2026-002',
    customerName: 'Siti Aminah',
    phone: '085712345678',
    serviceId: 'srv-2',
    serviceName: 'Cuci Komplit Express (6 Jam)',
    unit: 'kg',
    pricePerUnit: 12000,
    qty: 3,
    total: 36000,
    paymentStatus: 'Lunas',
    status: 'Siap Diambil',
    note: 'Parfum floral',
    createdAt: '2026-11-27T09:15:00',
  },
  {
    id: 'FW-2026-003',
    customerName: 'Ahmad Fauzi',
    phone: '082198765432',
    serviceId: 'srv-5',
    serviceName: 'Cuci Bedcover & Selimut',
    unit: 'pcs',
    pricePerUnit: 25000,
    qty: 2,
    total: 50000,
    paymentStatus: 'Lunas',
    status: 'Disetrika',
    note: 'Bedcover ukuran king',
    createdAt: '2026-11-26T15:40:00',
  },
  {
    id: 'FW-2026-004',
    customerName: 'Rina Melati',
    phone: '089611223344',
    serviceId: 'srv-6',
    serviceName: 'Dry Clean Jas / Kebaya',
    unit: 'pcs',
    pricePerUnit: 35000,
    qty: 1,
    total: 35000,
    paymentStatus: 'Lunas',
    status: 'Selesai',
    note: 'Gunakan hanger khusus',
    createdAt: '2026-11-25T11:00:00',
  },
];

let services = [];
let orders = [];
let activeTrackedCode = '';
let currentReceiptText = '';

// Utilities
function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDateTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Storage
function loadData() {
  try {
    const savedServices = localStorage.getItem(STORAGE_KEYS.SERVICES);
    const savedOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);
    services = savedServices ? JSON.parse(savedServices) : structuredClone(DEFAULT_SERVICES);
    orders = savedOrders ? JSON.parse(savedOrders) : structuredClone(DEFAULT_ORDERS);
  } catch (err) {
    services = structuredClone(DEFAULT_SERVICES);
    orders = structuredClone(DEFAULT_ORDERS);
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch (err) {
    showToast('Gagal menyimpan data ke penyimpanan lokal.');
  }
}

// Navigation
function initNavigation() {
  const navButtons = document.querySelectorAll('.nav-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      navButtons.forEach((b) => b.classList.remove('active'));
      tabPanels.forEach((panel) => panel.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });
}

// Portal Pelanggan
function renderDemoChips() {
  const container = document.getElementById('demo-chips');
  const sampleOrders = orders.slice(0, 4);

  if (sampleOrders.length === 0) {
    container.innerHTML = '<span class="muted-text">Belum ada data resi.</span>';
    return;
  }

  container.innerHTML = sampleOrders
    .map(
      (ord) =>
        `<button type="button" class="chip-btn" data-code="${escapeHTML(ord.id)}">${escapeHTML(ord.id)} (${escapeHTML(ord.status)})</button>`
    )
    .join('');

  container.querySelectorAll('.chip-btn').forEach((chip) => {
    chip.addEventListener('click', () => {
      const code = chip.dataset.code;
      document.getElementById('track-input').value = code;
      renderTrackResult(code);
    });
  });
}

function renderTrackResult(code) {
  const resultContainer = document.getElementById('track-result');
  const normalized = code.trim().toUpperCase();
  activeTrackedCode = normalized;

  const order = orders.find((o) => o.id.toUpperCase() === normalized);

  if (!order) {
    resultContainer.innerHTML = `
      <div class="card empty-state">
        <h3>Nomor Resi Tidak Ditemukan</h3>
        <p>Kode <strong>${escapeHTML(normalized)}</strong> tidak terdaftar. Periksa kembali nomor nota Anda.</p>
      </div>
    `;
    return;
  }

  const currentIdx = ORDER_STAGES.findIndex((s) => s.key === order.status);

  const stepsHTML = ORDER_STAGES.map((stage, idx) => {
    let stateClass = '';
    if (idx < currentIdx) stateClass = 'completed';
    else if (idx === currentIdx) stateClass = 'current';

    return `
      <div class="step-item ${stateClass}">
        <div class="step-circle">${idx < currentIdx ? '✓' : idx + 1}</div>
        <div>
          <div class="step-title">${stage.key}</div>
          <div class="step-sub">${stage.desc}</div>
        </div>
      </div>
    `;
  }).join('');

  const payBadge =
    order.paymentStatus === 'Lunas'
      ? '<span class="badge badge-success">Lunas</span>'
      : '<span class="badge badge-warning">Belum Lunas</span>';

  resultContainer.innerHTML = `
    <div class="card">
      <div class="section-header">
        <div>
          <span class="badge badge-info">Resi: ${escapeHTML(order.id)}</span>
          <h3 style="margin-top:6px;">Pelanggan: ${escapeHTML(order.customerName)}</h3>
          <p class="muted-text">Masuk pada ${formatDateTime(order.createdAt)}</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="openReceiptModal('${escapeHTML(order.id)}')">
          Lihat Nota Digital
        </button>
      </div>

      <div class="stepper">${stepsHTML}</div>

      <div class="detail-grid">
        <div class="detail-item">
          <span>Paket Layanan</span>
          <strong>${escapeHTML(order.serviceName)}</strong>
        </div>
        <div class="detail-item">
          <span>Berat / Jumlah</span>
          <strong>${order.qty} ${escapeHTML(order.unit)}</strong>
        </div>
        <div class="detail-item">
          <span>Total Biaya</span>
          <strong>${formatRupiah(order.total)}</strong>
        </div>
        <div class="detail-item">
          <span>Status Pembayaran</span>
          <div>${payBadge}</div>
        </div>
        <div class="detail-item">
          <span>Catatan</span>
          <strong>${order.note ? escapeHTML(order.note) : '-'}</strong>
        </div>
      </div>
    </div>
  `;
}

// Kasir & Manajemen Order
function renderKPIs() {
  const activeCount = orders.filter((o) => o.status !== 'Selesai').length;
  const processCount = orders.filter((o) =>
    ['Diterima', 'Dicuci', 'Disetrika'].includes(o.status)
  ).length;
  const readyCount = orders.filter((o) => o.status === 'Siap Diambil').length;
  const paidRevenue = orders
    .filter((o) => o.paymentStatus === 'Lunas')
    .reduce((sum, o) => sum + o.total, 0);

  document.getElementById('kpi-aktif').textContent = activeCount;
  document.getElementById('kpi-proses').textContent = processCount;
  document.getElementById('kpi-siap').textContent = readyCount;
  document.getElementById('kpi-pendapatan').textContent = formatRupiah(paidRevenue);
}

function renderOrders() {
  const tbody = document.getElementById('orders-tbody');
  const emptyBox = document.getElementById('orders-empty');
  const query = document.getElementById('order-search').value.trim().toLowerCase();
  const statusFilter = document.getElementById('order-filter').value;

  const filtered = orders.filter((ord) => {
    const matchesQuery =
      ord.id.toLowerCase().includes(query) ||
      ord.customerName.toLowerCase().includes(query) ||
      ord.phone.toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'ALL' || ord.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyBox.classList.remove('hidden');
    return;
  }

  emptyBox.classList.add('hidden');

  tbody.innerHTML = filtered
    .map((ord) => {
      const stageOptions = ORDER_STAGES.map(
        (s) =>
          `<option value="${s.key}" ${ord.status === s.key ? 'selected' : ''}>${s.key}</option>`
      ).join('');

      const payBadge =
        ord.paymentStatus === 'Lunas'
          ? '<span class="badge badge-success">Lunas</span>'
          : '<span class="badge badge-warning">Belum Lunas</span>';

      const payBtn =
        ord.paymentStatus !== 'Lunas'
          ? `<button type="button" class="btn btn-success btn-sm" onclick="markOrderPaid('${escapeHTML(ord.id)}')">Tandai Lunas</button>`
          : '';

      return `
        <tr>
          <td><strong>${escapeHTML(ord.id)}</strong><br><span class="muted-text" style="font-size:0.75rem;">${formatDateTime(ord.createdAt)}</span></td>
          <td><strong>${escapeHTML(ord.customerName)}</strong><br><span class="muted-text">${escapeHTML(ord.phone)}</span></td>
          <td>${escapeHTML(ord.serviceName)}<br><span class="muted-text">${ord.qty} ${escapeHTML(ord.unit)}</span></td>
          <td><strong>${formatRupiah(ord.total)}</strong></td>
          <td>${payBadge}</td>
          <td>
            <select class="status-select" aria-label="Ubah status ${escapeHTML(ord.id)}" onchange="updateOrderStatus('${escapeHTML(ord.id)}', this.value)">
              ${stageOptions}
            </select>
          </td>
          <td>
            <div class="action-group">
              ${payBtn}
              <button type="button" class="btn btn-outline btn-sm" onclick="openReceiptModal('${escapeHTML(ord.id)}')">Nota</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="deleteOrder('${escapeHTML(ord.id)}')">Hapus</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

window.updateOrderStatus = function (orderId, newStatus) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;

  order.status = newStatus;
  saveData();
  renderKPIs();
  renderOrders();
  renderDemoChips();

  if (activeTrackedCode === orderId.toUpperCase()) {
    renderTrackResult(orderId);
  }
  showToast(`Status ${orderId} diperbarui ke "${newStatus}".`);
};

window.markOrderPaid = function (orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;

  order.paymentStatus = 'Lunas';
  saveData();
  renderKPIs();
  renderOrders();

  if (activeTrackedCode === orderId.toUpperCase()) {
    renderTrackResult(orderId);
  }
  showToast(`Pembayaran ${orderId} ditandai Lunas.`);
};

window.deleteOrder = function (orderId) {
  if (!confirm(`Hapus transaksi ${orderId}?`)) return;
  orders = orders.filter((o) => o.id !== orderId);
  saveData();
  renderKPIs();
  renderOrders();
  renderDemoChips();
  showToast(`Transaksi ${orderId} dihapus.`);
};

// Modal Order Baru
function populateOrderServices() {
  const select = document.getElementById('ord-service');
  select.innerHTML = services
    .map(
      (srv) =>
        `<option value="${escapeHTML(srv.id)}">${escapeHTML(srv.name)} — ${formatRupiah(srv.price)}/${escapeHTML(srv.unit)}</option>`
    )
    .join('');
  updateOrderPreview();
}

function updateOrderPreview() {
  const serviceId = document.getElementById('ord-service').value;
  const qty = parseFloat(document.getElementById('ord-qty').value) || 0;
  const service = services.find((s) => s.id === serviceId);

  if (!service) {
    document.getElementById('ord-total-preview').textContent = 'Rp 0';
    return;
  }

  document.getElementById('ord-qty-unit').textContent = service.unit;
  const total = Math.round(service.price * qty);
  document.getElementById('ord-total-preview').textContent = formatRupiah(total);
}

function generateNextReceiptId() {
  const maxNum = orders.reduce((max, ord) => {
    const match = ord.id.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `FW-2026-${String(maxNum + 1).padStart(3, '0')}`;
}

function initOrderModal() {
  const modal = document.getElementById('modal-order');
  const openBtn = document.getElementById('btn-open-order-modal');
  const closeBtn = document.getElementById('btn-close-order-modal');
  const cancelBtn = document.getElementById('btn-cancel-order');
  const form = document.getElementById('order-form');

  const closeModal = () => modal.classList.add('hidden');

  openBtn.addEventListener('click', () => {
    if (services.length === 0) {
      showToast('Tambahkan minimal 1 paket layanan terlebih dahulu.');
      return;
    }
    populateOrderServices();
    modal.classList.remove('hidden');
  });

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  document.getElementById('ord-service').addEventListener('change', updateOrderPreview);
  document.getElementById('ord-qty').addEventListener('input', updateOrderPreview);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const service = services.find((s) => s.id === document.getElementById('ord-service').value);
    const qty = parseFloat(document.getElementById('ord-qty').value);
    if (!service || qty <= 0) return;

    const newOrder = {
      id: generateNextReceiptId(),
      customerName: document.getElementById('ord-name').value.trim(),
      phone: document.getElementById('ord-phone').value.trim(),
      serviceId: service.id,
      serviceName: service.name,
      unit: service.unit,
      pricePerUnit: service.price,
      qty,
      total: Math.round(service.price * qty),
      paymentStatus: document.getElementById('ord-payment').value,
      status: 'Diterima',
      note: document.getElementById('ord-note').value.trim(),
      createdAt: new Date().toISOString(),
    };

    orders.unshift(newOrder);
    saveData();
    renderKPIs();
    renderOrders();
    renderDemoChips();

    form.reset();
    closeModal();
    showToast(`Order ${newOrder.id} berhasil dibuat.`);
    openReceiptModal(newOrder.id);
  });
}

// Modal Nota Digital
window.openReceiptModal = function (orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;

  const receiptBody = document.getElementById('receipt-body');
  receiptBody.innerHTML = `
    <div class="receipt-center">
      <strong>FRESHWAVE LAUNDRY</strong>
      <p class="muted-text">Jl. Merdeka No. 45 • Telp/WA: 0812-0000-8899</p>
    </div>
    <div class="receipt-row"><span>No. Resi</span><strong>${escapeHTML(order.id)}</strong></div>
    <div class="receipt-row"><span>Tanggal</span><span>${formatDateTime(order.createdAt)}</span></div>
    <div class="receipt-row"><span>Pelanggan</span><span>${escapeHTML(order.customerName)}</span></div>
    <div class="receipt-row"><span>No. HP</span><span>${escapeHTML(order.phone)}</span></div>
    <hr style="border:none;border-top:1px dashed #cbd5e1;margin:8px 0;">
    <div class="receipt-row">
      <span>${escapeHTML(order.serviceName)} (${order.qty} ${escapeHTML(order.unit)} x ${formatRupiah(order.pricePerUnit)})</span>
    </div>
    <div class="receipt-row receipt-total">
      <span>TOTAL BAYAR</span>
      <span>${formatRupiah(order.total)}</span>
    </div>
    <div class="receipt-row"><span>Pembayaran</span><strong>${escapeHTML(order.paymentStatus)}</strong></div>
    <div class="receipt-row"><span>Status Cucian</span><strong>${escapeHTML(order.status)}</strong></div>
    <div class="receipt-row"><span>Catatan</span><span>${order.note ? escapeHTML(order.note) : '-'}</span></div>
    <p class="muted-text" style="text-align:center;margin-top:12px;font-size:0.75rem;">
      Gunakan kode resi <strong>${escapeHTML(order.id)}</strong> untuk cek status cucian secara online.
    </p>
  `;

  currentReceiptText = [
    `*NOTA DIGITAL FRESHWAVE LAUNDRY*`,
    `No. Resi: ${order.id}`,
    `Pelanggan: ${order.customerName}`,
    `Layanan: ${order.serviceName} (${order.qty} ${order.unit})`,
    `Total: ${formatRupiah(order.total)} (${order.paymentStatus})`,
    `Status Saat Ini: ${order.status}`,
    `Terima kasih telah menggunakan jasa FreshWave Laundry.`,
  ].join('\n');

  document.getElementById('modal-receipt').classList.remove('hidden');
};

function initReceiptModal() {
  const modal = document.getElementById('modal-receipt');
  document.getElementById('btn-close-receipt-modal').addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  document.getElementById('btn-print-receipt').addEventListener('click', () => {
    window.print();
  });

  document.getElementById('btn-copy-receipt').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentReceiptText);
      showToast('Teks nota berhasil disalin untuk WhatsApp.');
    } catch {
      showToast('Gagal menyalin teks nota.');
    }
  });
}

// Paket Layanan
function renderServices() {
  const grid = document.getElementById('services-grid');

  if (services.length === 0) {
    grid.innerHTML = '<p class="muted-text">Belum ada paket layanan tersedia.</p>';
    return;
  }

  grid.innerHTML = services
    .map(
      (srv) => `
      <div class="service-item">
        <div>
          <span class="badge badge-info">Estimasi: ${escapeHTML(srv.duration)}</span>
          <h3 style="margin-top:8px;">${escapeHTML(srv.name)}</h3>
        </div>
        <div class="service-footer">
          <span class="service-price">${formatRupiah(srv.price)} <small class="muted-text">/ ${escapeHTML(srv.unit)}</small></span>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteService('${escapeHTML(srv.id)}')">Hapus</button>
        </div>
      </div>
    `
    )
    .join('');
}

window.deleteService = function (serviceId) {
  if (!confirm('Hapus paket layanan ini?')) return;
  services = services.filter((s) => s.id !== serviceId);
  saveData();
  renderServices();
  showToast('Paket layanan dihapus.');
};

function initServiceForm() {
  const form = document.getElementById('service-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('srv-name').value.trim();
    const unit = document.getElementById('srv-unit').value;
    const duration = document.getElementById('srv-duration').value.trim();
    const price = parseInt(document.getElementById('srv-price').value, 10);

    if (!name || !duration || isNaN(price) || price <= 0) return;

    services.push({
      id: `srv-${Date.now()}`,
      name,
      unit,
      duration,
      price,
    });

    saveData();
    renderServices();
    form.reset();
    showToast(`Layanan "${name}" berhasil ditambahkan.`);
  });
}

// Inisialisasi Aplikasi
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  initNavigation();
  initOrderModal();
  initReceiptModal();
  initServiceForm();

  renderDemoChips();
  renderKPIs();
  renderOrders();
  renderServices();

  document.getElementById('track-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('track-input').value;
    renderTrackResult(code);
  });

  document.getElementById('order-search').addEventListener('input', renderOrders);
  document.getElementById('order-filter').addEventListener('change', renderOrders);

  document.getElementById('btn-reset-demo').addEventListener('click', () => {
    if (!confirm('Kembalikan seluruh data transaksi dan layanan ke pengaturan demo awal?')) return;
    localStorage.removeItem(STORAGE_KEYS.SERVICES);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    loadData();
    saveData();
    renderDemoChips();
    renderKPIs();
    renderOrders();
    renderServices();
    if (activeTrackedCode) renderTrackResult(activeTrackedCode);
    showToast('Data demo berhasil dipulihkan.');
  });
});
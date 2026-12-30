const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Cấu hình Base API URL
const API_BASE = "http://localhost:8080/api";
const API_NGUYEN_LIEU = `${API_BASE}/nguyen-lieu`;
const API_TAI_KHOAN = `${API_BASE}/tai-khoan`;

let tatCaNguyenLieu = []; // Lưu danh sách nguyên liệu từ DB

// ========================================================
// CHUYỂN TAB VÀ TẢI DỮ LIỆU TỰ ĐỘNG
// ========================================================
function showPage(pageId) {
  $$('.page-section').forEach(p => p.classList.remove('active'));
  $(`#${pageId}`).classList.add('active');
  $$('.nav-item').forEach(n => n.classList.remove('active'));
  $(`.nav-item[data-page="${pageId}"]`).classList.add('active');

  const titles = {
    'page-materials': 'Quản lý nguyên liệu',
    'page-suppliers': 'Quản lý nhà cung cấp',
    'page-inventory': 'Theo dõi tồn kho',
    'page-reports': 'Xem báo cáo',
    'page-accounts': 'Quản lý tài khoản nhân viên',
  };
  if (titles[pageId]) $('#topbar-title').textContent = titles[pageId];

  // Tải dữ liệu thật tương ứng theo từng Tab
  if (pageId === 'page-materials') {
    taiDanhSachNguyenLieu();
  } else if (pageId === 'page-inventory') {
    taiDanhSachTonKho();
  } else if (pageId === 'page-accounts') {
    taiDanhSachTaiKhoan();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Lắng nghe sự kiện chuyển trang ở Sidebar
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', () => showPage(item.dataset.page));
  });

  // Tải trang mặc định (Tab Nguyên liệu)
  taiDanhSachNguyenLieu();

  // Lắng nghe lọc tồn kho
  const inventoryFilter = $('#inventory-filter');
  if (inventoryFilter) {
    inventoryFilter.addEventListener('change', apDungBoLocVaTimKiem);
  }

  // Lắng nghe tìm kiếm tồn kho
  const searchInput = $('#inventory-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      apDungBoLocVaTimKiem();
    });
  }

  // Lắng nghe tìm kiếm tài khoản
  const accountSearchInput = $('#account-search');
  if (accountSearchInput) {
    accountSearchInput.addEventListener('input', (e) => {
      timKiemTaiKhoan(e.target.value.trim());
    });
  }
});


// ========================================================
// 1. CHỨC NĂNG QUẢN LÝ NGUYÊN LIỆU (TAB NGUYÊN LIỆU)
// ========================================================
async function taiDanhSachNguyenLieu() {
  const tbody = $('#materials-table-body');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">Đang tải dữ liệu...</td></tr>`;

  try {
    const response = await fetch(API_NGUYEN_LIEU);
    if (!response.ok) throw new Error("Không thể tải danh sách nguyên liệu");

    tatCaNguyenLieu = await response.json();
    hienThiBangNguyenLieu(tatCaNguyenLieu);

  } catch (error) {
    console.error("Lỗi:", error);
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--danger)">Không thể kết nối đến cơ sở dữ liệu!</td></tr>`;
  }
}

function hienThiBangNguyenLieu(danhSach) {
  const tbody = $('#materials-table-body');
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!danhSach || danhSach.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">Chưa có nguyên liệu nào trong CSDL.</td></tr>`;
    return;
  }

  danhSach.forEach(nl => {
    const ma = nl.maNguyenLieu || nl.id || '---';
    const ten = nl.tenNguyenLieu || '---';
    const dvt = nl.donViTinh || '---';
    const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
    const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
    const trangThaiDB = nl.trangThai || 'Hoạt động';

    let badgeStatus = `<span class="badge badge-success">Hoạt động</span>`;
    if (trangThaiDB === 'Ngừng sử dụng' || trangThaiDB === 'Disabled' || nl.trangThai === false) {
      badgeStatus = `<span class="badge badge-danger">Ngừng sử dụng</span>`;
    } else if (tonKho < toiThieu) {
      badgeStatus = `<span class="badge badge-warning">Dưới mức tối thiểu</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>NL${String(ma).padStart(3, '0')}</strong></td>
      <td>${ten}</td>
      <td>${dvt}</td>
      <td>${tonKho}</td>
      <td>${toiThieu}</td>
      <td>${badgeStatus}</td>
      <td>
        <div class="btn-group">
          <button class="btn btn-outline btn-sm" onclick="openModal('modal-add-material')">✏️ Sửa</button>
          <button class="btn btn-outline btn-sm" style="color:var(--danger)">🗑️ Xóa</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  const countInfo = $('#materials-count-info');
  if (countInfo) {
    countInfo.textContent = `Hiển thị ${danhSach.length} / ${danhSach.length} nguyên liệu`;
  }
}


// ========================================================
// 2. CHỨC NĂNG THEO DÕI TỒN KHO (TAB TỒN KHO)
// ========================================================
async function taiDanhSachTonKho() {
  try {
    const response = await fetch(API_NGUYEN_LIEU);
    if (!response.ok) throw new Error("Không thể tải dữ liệu tồn kho");

    tatCaNguyenLieu = await response.json();
    capNhatTheThongKe(tatCaNguyenLieu);
    hienThiBangTonKho(tatCaNguyenLieu);

  } catch (error) {
    console.error("Lỗi:", error);
    const tbody = $('#inventory-table-body');
    if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger)">Lỗi kết nối Server!</td></tr>`;
  }
}

function hienThiBangTonKho(danhSach) {
  const tbody = $('#inventory-table-body');
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!danhSach || danhSach.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Không tìm thấy nguyên liệu nào.</td></tr>`;
    return;
  }

  danhSach.forEach(nl => {
    const ma = nl.maNguyenLieu || nl.id || 'NL';
    const ten = nl.tenNguyenLieu || '';
    const dvt = nl.donViTinh || 'kg';
    const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
    const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
    const trangThaiDB = nl.trangThai || ''; 

    let cellTrangThai = '';
    let rowClass = '';

    if (trangThaiDB === 'Ngừng sử dụng' || trangThaiDB === 'Disabled' || nl.trangThai === false) {
      cellTrangThai = `<span class="badge badge-warning">Ngừng sử dụng</span>`;
      rowClass = 'disabled-stock';
    } else if (tonKho < toiThieu) {
      cellTrangThai = `<span class="badge badge-danger">⚠ Sắp hết</span>`;
      rowClass = 'low-stock';
    } else {
      cellTrangThai = `<span class="badge badge-success">Đủ hàng</span>`;
    }

    const tr = document.createElement('tr');
    if (rowClass) tr.className = rowClass;

    tr.innerHTML = `
      <td><strong>NL${String(ma).padStart(3, '0')}</strong></td>
      <td>${ten}</td>
      <td>${dvt}</td>
      <td>${tonKho}</td>
      <td>${toiThieu}</td>
      <td>${cellTrangThai}</td>
    `;
    tbody.appendChild(tr);
  });
}

function capNhatTheThongKe(danhSach) {
  let tong = danhSach.length;
  let duHang = 0;
  let sapHet = 0;
  let nhungSuDung = 0;

  danhSach.forEach(nl => {
    const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
    const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
    const trangThaiDB = nl.trangThai || '';

    if (trangThaiDB === 'Ngừng sử dụng' || trangThaiDB === 'Disabled' || nl.trangThai === false) {
      nhungSuDung++;
    } else if (tonKho < toiThieu) {
      sapHet++;
    } else {
      duHang++;
    }
  });

  if ($('#stat-total')) $('#stat-total').textContent = tong;
  if ($('#stat-normal')) $('#stat-normal').textContent = duHang;
  if ($('#stat-low')) $('#stat-low').textContent = sapHet;
  if ($('#stat-other')) $('#stat-other').textContent = nhungSuDung;

  const alertBox = $('#inventory-alert-box');
  if (alertBox) {
    if (sapHet > 0) {
      alertBox.innerHTML = `
        <div class="alert alert-danger">
          ⚠️ <strong>Cảnh báo:</strong> Có <strong>${sapHet} nguyên liệu</strong> dưới mức tồn tối thiểu cần bổ sung ngay!
        </div>`;
    } else {
      alertBox.innerHTML = `
        <div class="alert alert-success">
          ✓ Tất cả nguyên liệu trong kho hiện tại đều đảm bảo số lượng an toàn!
        </div>`;
    }
  }
}

function apDungBoLocVaTimKiem() {
  const filterValue = $('#inventory-filter') ? $('#inventory-filter').value : 'all';
  const searchValue = $('#inventory-search') ? $('#inventory-search').value.trim().toLowerCase() : '';

  const ketQuaLoc = tatCaNguyenLieu.filter(nl => {
    const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
    const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
    const trangThaiDB = nl.trangThai || '';
    
    const khopFilter = filterValue === 'all' || (filterValue === 'low' && tonKho < toiThieu && trangThaiDB !== 'Ngừng sử dụng');
    const khopSearch = (nl.tenNguyenLieu || '').toLowerCase().includes(searchValue);

    return khopFilter && khopSearch;
  });

  hienThiBangTonKho(ketQuaLoc);
}


// ========================================================
// 3. CHỨC NĂNG QUẢN LÝ TÀI KHOẢN (TAB TÀI KHOẢN)
// ========================================================
async function taiDanhSachTaiKhoan() {
  const tbody = $('#accounts-table-body');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Đang tải danh sách tài khoản...</td></tr>`;

  try {
    const response = await fetch(API_TAI_KHOAN);
    if (!response.ok) throw new Error("Không thể lấy danh sách tài khoản");

    const danhSachTaiKhoan = await response.json();
    hienThiBangTaiKhoan(Array.isArray(danhSachTaiKhoan) ? danhSachTaiKhoan : [danhSachTaiKhoan]);

  } catch (error) {
    console.error("Lỗi:", error);
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger)">Không thể lấy dữ liệu tài khoản từ CSDL!</td></tr>`;
  }
}

function hienThiBangTaiKhoan(danhSach) {
  const tbody = $('#accounts-table-body');
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!danhSach || danhSach.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Không có tài khoản nào.</td></tr>`;
    return;
  }

  danhSach.forEach(tk => 
    {
    const ma = tk.maTaiKhoan || tk.id || '---';
    const tenDangNhap = tk.tenDangNhap || '---';
    const role = tk.role || 'Nhân viên';
    const trangThai = tk.trangThai || 'Hoạt động';

    let badgeStatus = `<span class="badge badge-success">Hoạt động</span>`;
    let lockBtn = `<button class="btn btn-outline btn-sm" style="color:var(--danger)">🔒 Khóa</button>`;

    if (trangThai === 'Đã khóa' || trangThai === 'Locked' || trangThai === '0') {
      badgeStatus = `<span class="badge badge-danger">Đã khóa</span>`;
      lockBtn = `<button class="btn btn-outline btn-sm" style="color:var(--success)">🔓 Mở khóa</button>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>TK${String(ma).padStart(3, '0')}</strong></td>
      <td>${tenDangNhap}</td>
      <td>${role}</td>
      <td><code>${tenDangNhap}</code></td>
      <td>${badgeStatus}</td>
      <td>
        <div class="btn-group">
          <button class="btn btn-outline btn-sm" onclick="openModal('modal-add-account')">✏️ Sửa</button>
          <button class="btn btn-outline btn-sm">🔑 Đặt lại MK</button>
          ${lockBtn}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Chức năng tìm kiếm tài khoản theo tên đăng nhập bằng API
async function timKiemTaiKhoan(tenDangNhap) {
  if (!tenDangNhap) {
    taiDanhSachTaiKhoan();
    return;
  }

  const tbody = $('#accounts-table-body');
  
  try {
    const response = await fetch(`${API_TAI_KHOAN}/tim-kiem?tenDangNhap=${encodeURIComponent(tenDangNhap)}`);
    
    if (response.ok) {
      const taiKhoan = await response.json();
      hienThiBangTaiKhoan([taiKhoan]); // Tìm thấy 1 kết quả
    } else {
      if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Không tìm thấy tài khoản: "<strong>${tenDangNhap}</strong>"</td></tr>`;
    }
  } catch (error) {
    console.error("Lỗi khi tìm tài khoản:", error);
  }
}
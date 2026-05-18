const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const API_NGUYEN_LIEU = "http://localhost:8080/api/nguyen-lieu";
  let tatCaNguyenLieu = []; // Biến lưu danh sách nguyên liệu gốc từ server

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

    // Mỗi khi bấm vào tab tồn kho -> Tải dữ liệu thật từ Server
    if (pageId === 'page-inventory') {
      taiDanhSachTonKho();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    $$('.nav-item').forEach(item => {
      item.addEventListener('click', () => showPage(item.dataset.page));
    });

    // Lắng nghe bộ lọc: Tất cả / Dưới mức tối thiểu
    const inventoryFilter = $('#inventory-filter');
    if (inventoryFilter) {
      inventoryFilter.addEventListener('change', () => {
        apDungBoLocVaTimKiem();
      });
    }

    // Lắng nghe ô tìm kiếm theo tên nguyên liệu
    const searchInput = $('#inventory-search');
    if (searchInput) {
      searchInput.addEventListener('input', async () => {
        const value = searchInput.value.trim();
        
        if (value === "") {
          taiDanhSachTonKho(); // Nếu trống thì hiển thị lại tất cả
          return;
        }

        try {
          // Gọi API Tìm kiếm theo tên của bạn
          const response = await fetch(`${API_NGUYEN_LIEU}/serach?name=${encodeURIComponent(value)}`);
          
          if (response.ok) {
            const nl = await response.json();
            hienThiLenBang([nl]); // Hiển thị 1 kết quả tìm thấy duy nhất từ API
          } else if (response.status === 404) {
            // Tìm kiếm tương đối ở Client (chứa ký tự) nếu API không khớp tuyệt đối
            const ketQuaClient = tatCaNguyenLieu.filter(item => 
              item.tenNguyenLieu.toLowerCase().includes(value.toLowerCase())
            );
            hienThiLenBang(ketQuaClient);
          }
        } catch (error) {
          console.error("Lỗi tìm kiếm:", error);
        }
      });
    }
  });

  // ========================================================
  // CORE FUNCTIONS: TẢI, TÍNH TOÁN VÀ ĐỔ DỮ LIỆU
  // ========================================================
  
  async function taiDanhSachTonKho() {
    try {
      const response = await fetch(API_NGUYEN_LIEU);
      if (!response.ok) throw new Error("Không thể tải danh sách");

      tatCaNguyenLieu = await response.json();
      
      // 1. Tính toán & Cập nhật các thẻ thống kê (Tổng, Đủ, Sắp hết, Ngừng dùng)
      capNhatTheThongKe(tatCaNguyenLieu);
      
      // 2. Render dữ liệu ra bảng
      hienThiLenBang(tatCaNguyenLieu);

    } catch (error) {
      console.error(error);
      const tbody = $('#inventory-table-body');
      if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger)">Lỗi kết nối Server!</td></tr>`;
    }
  }

  function hienThiLenBang(danhSach) {
    const tbody = $('#inventory-table-body');
    if (!tbody) return;

    tbody.innerHTML = "";

    if (danhSach.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Không tìm thấy nguyên liệu nào.</td></tr>`;
      return;
    }

    danhSach.forEach(nl => {
      const ma = nl.maNguyenLieu || nl.id || 'NL';
      const ten = nl.tenNguyenLieu || '';
      const dvt = nl.donViTinh || 'kg';
      const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
      const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
      
      // Lấy trạng thái từ DB (Giả định giá trị là "Ngừng sử dụng" hoặc "Hoạt động")
      const trangThaiDB = nl.trangThai || ''; 

      let cellTrangThai = '';
      let rowClass = '';

      // Biện luận trạng thái hiển thị chuẩn giao diện
      if (trangThaiDB === 'Ngừng sử dụng' || trangThaiDB === 'Disabled' || nl.trangThai === false) {
        cellTrangThai = `<span class="badge badge-warning">Ngừng sử dụng</span>`;
        rowClass = 'disabled-stock'; // Lớp CSS mờ dòng nếu muốn
      } else if (tonKho < toiThieu) {
        cellTrangThai = `<span class="badge badge-danger">⚠ Sắp hết</span>`;
        rowClass = 'low-stock'; // Lớp CSS chuyển chữ đỏ cảnh báo nguy hiểm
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

      // Kiểm tra trạng thái ngừng sử dụng trước
      if (trangThaiDB === 'Ngừng sử dụng' || trangThaiDB === 'Disabled' || nl.trangThai === false) {
        nhungSuDung++;
      } else if (tonKho < toiThieu) {
        sapHet++;
      } else {
        duHang++;
      }
    });

    // Đổ số liệu thật lên các thẻ UI
    if ($('#stat-total')) $('#stat-total').textContent = tong;
    if ($('#stat-normal')) $('#stat-normal').textContent = duHang;
    if ($('#stat-low')) $('#stat-low').textContent = sapHet;
    if ($('#stat-other')) $('#stat-other').textContent = nhungSuDung; // Cập nhật số lượng Ngừng sử dụng thật!

    // Hiển thị khung Alert cảnh báo nhanh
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
    const filterValue = $('#inventory-filter').value;
    const searchValue = $('#inventory-search').value.trim().toLowerCase();

    const ketQuaLoc = tatCaNguyenLieu.filter(nl => {
      const tonKho = nl.soLuongTon !== undefined ? nl.soLuongTon : 0;
      const toiThieu = nl.tonToiThieu !== undefined ? nl.tonToiThieu : 0;
      const trangThaiDB = nl.trangThai || '';
      
      // Thỏa mãn bộ lọc (Tất cả / Chỉ lấy hàng sắp hết và không bị ngừng sử dụng)
      const khopFilter = filterValue === 'all' || (filterValue === 'low' && tonKho < toiThieu && trangThaiDB !== 'Ngừng sử dụng');
      const khopSearch = nl.tenNguyenLieu.toLowerCase().includes(searchValue);

      return khopFilter && khopSearch;
    });

    hienThiLenBang(ketQuaLoc);
  }
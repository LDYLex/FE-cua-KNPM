const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function showPage(pageId) {
    $$('.page-section').forEach(p => p.classList.remove('active'));
    $(`#${pageId}`).classList.add('active');
    $$('.nav-item').forEach(n => n.classList.remove('active'));
    $(`.nav-item[data-page="${pageId}"]`).classList.add('active');

    const titles = {
      'page-view-materials': 'Xem danh sách nguyên liệu',
      'page-import': 'Tạo phiếu nhập kho',
      'page-export': 'Tạo phiếu xuất kho',
      'page-stockcheck': 'Kiểm kê kho',
      'page-condition': 'Báo cáo tình trạng nguyên liệu',
    };
    if (titles[pageId]) $('#topbar-title').textContent = titles[pageId];
  }

  function addItemRow(containerId) {
    const container = $(`#${containerId}`);
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
      <div class="form-group" style="flex:2">
        <select class="form-control import-material-select" required>
          <option value="">-- Chọn nguyên liệu --</option>
          <option value="Bột mì">NL001 - Bột mì</option>
          <option value="Đường cát">NL002 - Đường cát</option>
          <option value="Sữa tươi">NL003 - Sữa tươi</option>
          <option value="Trứng gà">NL004 - Trứng gà</option>
          <option value="Bơ lạt">NL005 - Bơ lạt</option>
        </select>
      </div>
      <div class="form-group" style="flex:1"><input type="number" class="form-control import-qty" placeholder="Số lượng" min="1" required></div>
      <div class="form-group" style="flex:1"><input type="number" class="form-control import-price" placeholder="Đơn giá" min="0" required></div>
      <button type="button" class="btn btn-outline btn-sm btn-icon" onclick="this.closest('.item-row').remove()" title="Xóa">✕</button>
    `;
    container.appendChild(row);
  }

  function addExportItemRow(containerId) {
    const container = $(`#${containerId}`);
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
      <div class="form-group" style="flex:2">
        <select class="form-control export-material-select" required>
          <option value="">-- Chọn nguyên liệu --</option>
          <option value="Bột mì">NL001 - Bột mì (Tồn: 150 kg)</option>
          <option value="Đường cát">NL002 - Đường cát (Tồn: 80 kg)</option>
          <option value="Sữa tươi">NL003 - Sữa tươi (Tồn: 45 lít)</option>
          <option value="Trứng gà">NL004 - Trứng gà (Tồn: 200 quả)</option>
          <option value="Bơ lạt">NL005 - Bơ lạt (Tồn: 8 kg)</option>
        </select>
      </div>
      <div class="form-group" style="flex:1"><input type="number" class="form-control" placeholder="Số lượng" min="1" required></div>
      <button type="button" class="btn btn-outline btn-sm btn-icon" onclick="this.closest('.item-row').remove()" title="Xóa">✕</button>
    `;
    container.appendChild(row);
  }

  document.addEventListener('DOMContentLoaded', () => {
    $$('.nav-item').forEach(item => {
      item.addEventListener('click', () => showPage(item.dataset.page));
    });

    $('.btn-logout').addEventListener('click', () => { window.location.href = 'login.html'; });

    $$('.btn-save-demo').forEach(btn => {
      btn.addEventListener('click', () => alert('✓ Thao tác thành công! (Demo)'));
    });

    // ==========================================
    // XỬ LÝ KẾT NỐI API PHIẾU NHẬP
    // ==========================================
const formPhieuNhap = $('#form-phieu-nhap');

if (formPhieuNhap) {

    formPhieuNhap.addEventListener('submit', async (e) => {

        e.preventDefault();

        // ===== LẤY DỮ LIỆU =====

        // Mã phiếu nhập
        const maphieunhap =
            formPhieuNhap.querySelector('input[type="text"]').value.trim();

        // Ngày nhập
        const ngaynhap =
            document.querySelector('#import-date').value;

        // Nhà cung cấp
        const nhacungcap =
            document.querySelector('#import-supplier').value.trim();

        // Người giao hàng
        const giaohang =
            formPhieuNhap.querySelectorAll('input[type="text"]')[1].value.trim();

        // Danh sách nguyên liệu
        const materialSelects =
            document.querySelectorAll('.import-material-select');

        // Số lượng
        const qtyInputs =
            document.querySelectorAll('.import-qty');

        // Đơn giá
        const priceInputs =
            document.querySelectorAll('.import-price');

        // ===== VALIDATE =====

        if (!maphieunhap || !ngaynhap || !nhacungcap) {
            alert("Vui lòng nhập đầy đủ thông tin!");
            return;
        }

        // ===== QUERY PARAMS =====

        const params = new URLSearchParams();

        // Đúng thứ tự backend
        params.append('maphieunhap', maphieunhap);

        params.append('ngaynhap', ngaynhap);

        params.append('nhacungcap', nhacungcap);

        params.append('giaohang', giaohang);

        // ===== DANH SÁCH NGUYÊN LIỆU =====

        for (let i = 0; i < materialSelects.length; i++) {

            const ng = materialSelects[i].value.trim();

            const sl = qtyInputs[i]
                ? qtyInputs[i].value.trim()
                : '';

            const dongia = priceInputs[i]
                ? priceInputs[i].value.trim()
                : '';

            // Validate
            if (!ng || !sl || !dongia) {
                alert(`Vui lòng nhập đầy đủ thông tin dòng ${i + 1}`);
                return;
            }

            // append nguyên liệu
            params.append('ng', ng);

            // backend hiện chỉ nhận 1 sl và 1 dongia
            if (i === 0) {

                params.append('sl', parseInt(sl));

                params.append('dongia', parseInt(dongia));
            }
        }

        // ===== GHI CHÚ PHẢI NẰM CUỐI =====

        const ghichu =
            formPhieuNhap.querySelector('textarea').value.trim();

        params.append('ghichu', ghichu);

        console.log(params.toString());

        try {

            const response = await fetch(
                `http://localhost:8080/api/phieu-nhap/download?${params.toString()}`,
                {
                    method: 'GET'
                }
            );

            if (!response.ok) {
                throw new Error(`Server error ${response.status}`);
            }

            // ===== NHẬN FILE CSV =====

            const blob = await response.blob();

            const url = window.URL.createObjectURL(blob);

            const a = document.createElement('a');

            a.href = url;

            a.download =
                `PhieuNhap_${new Date().toISOString().slice(0, 10)}.csv`;

            document.body.appendChild(a);

            a.click();

            a.remove();

            window.URL.revokeObjectURL(url);

            alert('✓ Xuất phiếu nhập thành công!');

        } catch (error) {

            console.error(error);

            alert('Không thể kết nối server!');

        }

    });

}
    // ==========================================
    // XỬ LÝ KẾT NỐI API PHIẾU XUẤT
    // ==========================================
const formPhieuXuat = document.querySelector('#form-phieu-xuat');

if (formPhieuXuat) {

    formPhieuXuat.addEventListener('submit', async (e) => {

        e.preventDefault();

        // ===== Lấy dữ liệu =====

        // Mã phiếu xuất
        const maphieuxuat =
            formPhieuXuat.querySelector('input[type="text"]').value.trim();

        // Ngày xuất
        const ngayxuat =
            document.querySelector('#export-date').value;

        // Bộ phận nhận
        const BophanNhan =
            formPhieuXuat.querySelector('select').value;

        // Lý do
        const lido =
            document.querySelector('#export-reason').value.trim();

        // Ghi chú
        const ghichu =
            formPhieuXuat.querySelector('textarea').value.trim();

        // Danh sách nguyên liệu
        const materialSelects =
            document.querySelectorAll('.export-material-select');

        // Danh sách số lượng
        const qtyInputs =
            document.querySelectorAll('.export-qty');

        // ===== Validate =====

        if (!maphieuxuat || !ngayxuat || !BophanNhan || !lido) {
            alert('Vui lòng nhập đầy đủ thông tin!');
            return;
        }

        if (materialSelects.length === 0) {
            alert('Chưa có nguyên liệu!');
            return;
        }

        // ===== Tạo Query Params =====

        const params = new URLSearchParams();

        params.append('maphieuxuat', maphieuxuat);
        params.append('ngayxuat', ngayxuat);
        params.append('BophanNhan', BophanNhan);
        params.append('lido', lido);
        params.append('ghichu', ghichu);

        // ===== Duyệt nguyên liệu =====

        for (let i = 0; i < materialSelects.length; i++) {

            const nl = materialSelects[i].value.trim();

            const sl = qtyInputs[i]
                ? qtyInputs[i].value.trim()
                : '';

            // Validate
            if (!nl) {
                alert(`Vui lòng chọn nguyên liệu dòng ${i + 1}`);
                return;
            }

            if (!sl || parseInt(sl) <= 0) {
                alert(`Số lượng dòng ${i + 1} không hợp lệ`);
                return;
            }

            // append nguyên liệu
            params.append('nl', nl);

            // backend hiện chỉ nhận 1 int sl
            // nên lấy số lượng dòng đầu tiên
            if (i === 0) {
                params.append('sl', parseInt(sl));
            }
        }

        console.log(params.toString());

        try {

            const response = await fetch(
                `http://localhost:8080/api/phieu-xuat/xuatkho?${params.toString()}`,
                {
                    method: 'GET'
                }
            );

            if (!response.ok) {
                throw new Error(`Server error: ${response.status}`);
            }

            // ===== Nhận file CSV =====

            const blob = await response.blob();

            // tạo URL tạm
            const url = window.URL.createObjectURL(blob);

            // tạo link tải file
            const a = document.createElement('a');

            a.href = url;

            a.download =
                `PhieuXuat_${new Date().toISOString().slice(0, 10)}.csv`;

            document.body.appendChild(a);

            a.click();

            // cleanup
            a.remove();

            window.URL.revokeObjectURL(url);

            alert('✓ Xuất kho thành công!');

        } catch (error) {

            console.error(error);

            alert('Không thể kết nối server!');

        }

    });

}

  });
  
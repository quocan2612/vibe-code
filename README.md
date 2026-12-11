# Trang bán hàng Điện Máy Thành Trung

- `public/`: trang bán hàng (`index.html`), trang quản trị (`admin.html`), ảnh, dữ liệu mặc định (`products.json`).
- `functions/`: máy chủ nhỏ chạy trên Cloudflare (đăng nhập, lưu sản phẩm, tải ảnh).
- `scripts/`: script triển khai thủ công (không cần nếu đã nối Git với Cloudflare Pages).

## Cài đặt một lần (dự án dạng Worker, địa chỉ `.workers.dev`)
- `wrangler.jsonc` đã khai báo sẵn: thư mục `public` làm trang tĩnh, `src/worker.js` làm máy chủ, và kho KV tên `STORE` (Cloudflare tự tạo khi deploy).
- Trong dự án Worker > Settings > Build: **Deploy command** để là `npx wrangler deploy`, Build command để trống.
- Settings > Variables and Secrets: thêm 3 biến loại **Secret**: `ADMIN_USER`, `ADMIN_PASS` (từ 12 ký tự), `SESSION_SECRET` (chuỗi ngẫu nhiên từ 32 ký tự).
- Deploy lại (đẩy một commit hoặc Retry build). Nếu thiếu gì, trang `/admin` sẽ báo rõ.
- Nếu dùng Cloudflare Pages thay vì Worker thì thư mục `functions/` tự chạy, gắn KV tên `STORE` và 3 biến trên trong Settings của dự án Pages.

## Dùng hằng ngày
Mở `https://tên-miền-của-bạn/admin`, đăng nhập, sửa giá, thêm, sửa, xóa sản phẩm và dịch vụ, tải ảnh, bấm **Lưu lên website**. Trang bán hàng đọc dữ liệu từ KV nên đổi ngay, không cần commit hay deploy.

Chưa lưu lần nào thì trang bán hàng dùng `public/products.json` (dữ liệu mẫu ban đầu).

## Giới hạn cần biết
- Ảnh và danh sách lưu trong KV. Ảnh cũ không còn dùng sẽ không tự xóa.
- Cần cấu hình KV, nếu thiếu, trang quản trị báo lỗi "chưa được cấu hình".
- Tắt hoặc đổi mật khẩu: sửa biến `ADMIN_PASS` rồi deploy lại.

## Đơn hàng
- Khách bấm "Gửi đơn hàng" thì đơn được lưu vào KV (giá và tên món lấy từ máy chủ). Xem trong `/admin` > tab **Đơn hàng**.
- Admin đang mở sẽ kiểm tra đơn mới mỗi 30 giây: hiện số đỏ trên tab, thanh thông báo, tiếng "ting" và thông báo của trình duyệt (bấm "Bật thông báo trên máy này"). Đóng trang admin thì không có thông báo, cần thêm kênh như Telegram.
- Mỗi khách đặt tối đa 5 đơn trong 10 phút (chống spam).

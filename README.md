# Trang bán hàng Điện Máy Thành Trung

- `public/`: trang bán hàng (`index.html`), trang quản trị (`admin.html`), ảnh, dữ liệu mặc định (`products.json`).
- `functions/`: máy chủ nhỏ chạy trên Cloudflare (đăng nhập, lưu sản phẩm, tải ảnh).
- `scripts/`: script triển khai thủ công (không cần nếu đã nối Git với Cloudflare Pages).

## Cài đặt một lần trên Cloudflare Pages
Cloudflare Pages: Build command để trống, Build output directory = `public`, Production branch = `main`.

1. **Tạo kho dữ liệu KV:** Workers & Pages > KV > Create a namespace (tên bất kỳ, ví dụ `thanh-trung`).
2. **Gắn vào dự án Pages:** dự án > Settings > Bindings > Add > KV namespace. Variable name phải là `STORE`, chọn namespace vừa tạo (gắn cho Production).
3. **Đặt tài khoản quản trị:** dự án > Settings > Variables and Secrets (Production), thêm 3 biến (nên chọn loại Secret):
   - `ADMIN_USER`: tên đăng nhập bạn chọn
   - `ADMIN_PASS`: mật khẩu mạnh, từ 12 ký tự
   - `SESSION_SECRET`: chuỗi ngẫu nhiên dài từ 32 ký tự (dùng riêng, không trùng mật khẩu)
4. **Deploy lại** (Deployments > Retry deployment, hoặc đẩy một commit mới) để binding và biến có hiệu lực.

## Dùng hằng ngày
Mở `https://tên-miền-của-bạn/admin`, đăng nhập, sửa giá, thêm, sửa, xóa sản phẩm và dịch vụ, tải ảnh, bấm **Lưu lên website**. Trang bán hàng đọc dữ liệu từ KV nên đổi ngay, không cần commit hay deploy.

Chưa lưu lần nào thì trang bán hàng dùng `public/products.json` (dữ liệu mẫu ban đầu).

## Giới hạn cần biết
- Ảnh và danh sách lưu trong KV. Ảnh cũ không còn dùng sẽ không tự xóa.
- Cần cấu hình KV, nếu thiếu, trang quản trị báo lỗi "chưa được cấu hình".
- Tắt hoặc đổi mật khẩu: sửa biến `ADMIN_PASS` rồi deploy lại.

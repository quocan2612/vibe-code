# Trang bán hàng Điện Máy Thành Trung

Cấu trúc:
- `public/index.html`: toàn bộ trang web (sửa file này để đổi sản phẩm, giá).
- `scripts/deploy.sh`: đưa trang lên mạng bằng một lệnh.
- `scripts/add-domain.sh`: gắn tên miền và tạo DNS tự động.
- `.github/workflows/deploy.yml`: tự đưa lên mạng mỗi khi bạn cập nhật code trên GitHub.

## Những việc chỉ bạn làm được (một lần)
1. Mua tên miền (cần thanh toán, `.vn` cần giấy tờ xác minh).
2. Tạo tài khoản Cloudflare miễn phí, thêm tên miền vào Cloudflare rồi đổi nameserver tại nơi mua theo hướng dẫn của Cloudflare.
3. Tạo API Token ở Cloudflare (My Profile > API Tokens) với quyền: Account > Cloudflare Pages > Edit, và Zone > DNS > Edit.
4. Lấy Account ID ở trang Overview của Cloudflare.

## Cách 1: chạy từ máy (cần Node.js)
```bash
export CLOUDFLARE_API_TOKEN=...      # token ở bước 3
export CLOUDFLARE_ACCOUNT_ID=...     # ID ở bước 4
./scripts/deploy.sh
DOMAIN=thanhtrung.com ./scripts/add-domain.sh
```

## Cách 2: tự động qua GitHub
1. Tạo kho GitHub, đẩy thư mục này lên nhánh `main`.
2. Settings > Secrets and variables > Actions: thêm secret `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
3. Từ đó mỗi lần sửa `public/index.html` và đẩy lên, trang tự cập nhật.
4. Chạy `add-domain.sh` một lần để gắn tên miền.

Không bao giờ dán token vào file code hay gửi cho người khác.

## Trang quản trị (admin.html)
- Mở `https://tên-miền-của-bạn/admin.html` để đổi giá, thêm, sửa, xóa sản phẩm và dịch vụ, ẩn hàng hết, đổi ảnh.
- Bấm "Tải products.json", chép file vào thư mục `public` (thay file cũ), rồi chạy `./scripts/deploy.sh` hoặc đẩy lên GitHub. Trang bán hàng đọc `products.json` nên tự cập nhật.
- Bản nháp chỉ lưu trong trình duyệt bạn đang dùng cho đến khi bạn đưa file lên mạng.
- **Bảo mật:** `admin.html` chưa có mật khẩu và mọi người biết đường dẫn đều mở được trang. Họ không sửa được trang bán hàng vì chỉ bạn đưa file lên mạng. Nếu muốn khóa hẳn, bật Cloudflare Access (miễn phí cho nhóm nhỏ) cho đường dẫn `/admin.html`.

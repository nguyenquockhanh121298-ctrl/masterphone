# Masterphone Cần Thơ: bảng giá, báo giá, bảo hành

Đây là website chạy độc lập trên Vercel, chuyển từ app trên Claude.

## Cấu trúc

- `index.html`: giao diện (tra giá, báo giá, bảo hành, sửa bảng giá).
- `shim.js`: kết nối giao diện với máy chủ.
- `api/`: máy chủ nhỏ của Vercel.
  - `data.js`: bảng giá. Ai cũng xem được, chỉ chủ tiệm được lưu.
  - `db.js`: báo giá và phiếu bảo hành. Chỉ chủ tiệm xem và sửa được.
  - `login.js`: đăng nhập chủ tiệm.
- Dữ liệu được lưu trong Upstash Redis, gói miễn phí, kết nối qua Vercel.

## Cần đặt trên Vercel

| Biến | Ý nghĩa |
|---|---|
| `ADMIN_PASSWORD` | Mật khẩu chủ tiệm (anh tự đặt) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel tự thêm khi anh kết nối Upstash Redis |

## Sử dụng

- **Khách hàng:** mở `https://<ten-web>.vercel.app`.
- **Chủ tiệm đăng nhập:** mở `https://<ten-web>.vercel.app/#dang-nhap`, rồi gõ mật khẩu.
- **Đăng xuất:** mở `.../#dang-xuat`.

Lần chạy đầu, web dùng bảng giá có sẵn trong `index.html`. Từ lần đầu anh bấm "Lưu & cập nhật", giá sẽ được lưu trên máy chủ. Mỗi lần lưu, máy chủ giữ lại một bản sao lưu của lần trước, ở khoá `catalog:backup`.

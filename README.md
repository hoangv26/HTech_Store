# HTech — Website Bán Hàng Công Nghệ Tích Hợp AI

Website thương mại điện tử công nghệ fullstack xây dựng với **React (Vite) + Tailwind CSS**, **Node.js (Express)** và **SQLite (`node:sqlite`)**.

## Tính năng chính
- **Cửa hàng (Storefront):** danh mục Laptop, Điện thoại, Âm thanh, Màn hình, Phụ kiện, Đồng hồ, Hàng cũ; bộ lọc thương hiệu, khoảng giá & chi nhánh (Hà Nội, TP.HCM, Đà Nẵng).
- **Trợ lý HTech AI:** tư vấn chọn máy, tìm kiếm ngôn ngữ tự nhiên, gợi ý cá nhân hóa, phân tích pin/tác vụ và thao tác giỏ hàng trực tiếp (hỗ trợ cả Smart Local AI lẫn Gemini/OpenAI API).
- **Kho hàng theo tình trạng & chi nhánh:** Hàng mới 100%, Hàng cũ (99%), Đổi trả bảo hành kèm tồn kho/giá theo từng cửa hàng và nút gọi hotline.
- **Thu cũ đổi mới:** chọn máy muốn lên đời trước → định giá máy cũ & tính tiền bù thêm trực tiếp.
- **Trả góp 0%:** bảng tính trả góp thẻ tín dụng (0%) & công ty tài chính (CCCD), đăng ký trực tuyến.
- **Mã giảm giá & HTech Member:** áp dụng voucher trong giỏ hàng, trang `/chinh-sach`, trang `/member` tích điểm & đổi voucher theo hạng (Thành viên / Bạc / Vàng / Kim cương).
- **Gửi email xác nhận đơn hàng:** tích hợp `nodemailer` (Gmail App Password / SMTP), cấu hình trực tiếp trong trang quản trị.
- **Trang quản trị độc lập (`/admin`):** tổng quan KPI, CRUD sản phẩm, quản lý đơn hàng, mã giảm giá, hồ sơ trả góp, phiếu thu cũ, cấu hình Email & AI.

## Cài đặt & Chạy local
```powershell
# Cài dependencies
npm --prefix server install
npm --prefix client install

# Chạy backend (http://localhost:3001)
npm run dev:server

# Chạy frontend (http://localhost:5173)
npm run dev:client
```

## Cấu hình tùy chọn
Sao chép `server/.env.example` thành `server/.env` để điền `GEMINI_API_KEY` / `OPENAI_API_KEY` hoặc cấu hình SMTP email. Bạn cũng có thể cấu hình trực tiếp cả AI lẫn Email trong **`/admin`**.

## Tài khoản demo (tự tạo khi chạy lần đầu)
- **Admin (`/admin`):** `admin@techpulse.vn` / `admin123`
- **Khách hàng (`/member`):** `khach@techpulse.vn` / `123456`

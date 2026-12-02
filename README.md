# VINTA.STORE

Website bán dịch vụ AI và tự động hóa của VINTA (Việt Nam Tự động hóa): xem dịch vụ, ước giá trực tiếp, đặt đơn, cọc hoặc trả đủ qua PayOS, tra cứu tiến độ, và trang quản trị để chủ site sửa mọi nội dung.

- Tiếng Việt mặc định ở `/`, tiếng Anh ở `/en`. Admin ở `/admin` (chỉ tiếng Việt).
- Bộ nhận diện: `brand/` (logo "Vòng lặp mở", Mâm xôi `#C8174F`, Mực `#1E1424`, Hồng sữa `#FBE9EF`, Lexend).
- Bảng giá nền và nguồn: `research/bang-gia-nen-vinta.md`. Mục không có giá hiển thị "Báo giá sau khảo sát".

## Công nghệ

Next.js 16 (App Router, standalone) · TypeScript · Tailwind CSS 4 · next-intl · SQLite (better-sqlite3 + Drizzle) · Auth.js (email + mật khẩu, argon2) · PayOS · Nodemailer · Telegram Bot API · Vitest · Playwright · Docker + Caddy.

## Chạy trên máy

Yêu cầu Node 24.

```sh
npm ci
cp .env.example .env          # điền AUTH_SECRET (openssl rand -base64 48), ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:seed               # tạo data/vinta.db, dịch vụ, bảng giá, FAQ, bài viết mẫu, tài khoản admin
npm run dev                   # http://localhost:3000
```

`PAYOS_MODE=mock` (mặc định trong `.env.example`) không gọi PayOS: nút thanh toán mở `/payos-mock`, giả lập webhook có chữ ký thật. Để trống `SMTP_HOST` thì email chỉ ghi log.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Build standalone (kèm chép static/public vào `.next/standalone`) |
| `npm start` | Chạy bản build: `node .next/standalone/server.js` |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit + integration (Vitest, SQLite trong RAM) |
| `npm run test:e2e` | Playwright trên bản build, cổng 3100, DB riêng `data/e2e`, PayOS mock |
| `npm run db:seed` | Điền dữ liệu mẫu cho bảng còn trống, không ghi đè |
| `npm run db:backup` | Sao lưu SQLite trực tuyến vào `data/backups` |
| `npm run db:generate` | Tạo migration Drizzle sau khi sửa `src/server/db/schema.ts` |

## Cấu trúc

```
src/app/[locale]/      trang public song ngữ (dịch vụ, bảng giá, blog, đặt đơn, tài khoản…)
src/app/admin/         trang quản trị
src/app/actions/       server actions (đặt đơn, đăng nhập, admin)
src/app/api/           webhook PayOS, cron đối soát, health, Auth.js
src/server/            nghiệp vụ: đơn hàng, thanh toán, email, cài đặt, admin
src/lib/               tính giá, mã đơn, validation (dùng chung client/server)
messages/              chuỗi giao diện vi/en
drizzle/               migration SQL
scripts/seed/          dữ liệu mẫu
tests/                 unit, integration, e2e
```

## Thanh toán

- Cọc mặc định 30% (sửa ở Admin → Nội dung chung, hoặc cọc riêng từng dịch vụ). Tên miền, VPS, SSL trả 100% trước.
- Mã đơn dạng `VT-YYMMDD-XXXX`. Mỗi lần trả có một `orderCode` PayOS riêng.
- Webhook kiểm tra chữ ký và chỉ ghi nhận mỗi khoản một lần; vòng đối soát 5 phút bắt các webhook bị lỡ; trang kết quả không tin tham số URL.
- Chi tiết: [docs/payos-webhook.md](docs/payos-webhook.md).

## Bảo mật

- Khóa bí mật chỉ nằm trong `.env` (không commit). Admin → Cấu hình máy chủ chỉ báo đã đặt hay chưa.
- Form có honeypot và giới hạn tần suất; mọi dữ liệu vào đều qua Zod; mật khẩu băm argon2.
- Server actions của Next kiểm tra Origin (chống CSRF); route upload kiểm tra Origin riêng. Cookie phiên `SameSite=Lax`, httpOnly.
- Header bảo mật (CSP, HSTS, X-Frame-Options…) trong `next.config.ts`.
- Ảnh tải lên được nhận diện theo nội dung tệp, không nhận SVG.

## Triển khai

Docker image build trong CI và đẩy lên GHCR; VPS chỉ kéo image về chạy cùng Caddy. Hướng dẫn đầy đủ (Oracle Linux, swap, tường lửa, SELinux, sao lưu, khôi phục): [docs/deploy.md](docs/deploy.md).

## Nội dung cần chủ site xem lại

Các mục sau là nội dung mẫu, sửa trong admin trước khi mở bán:

- Thông tin liên hệ, địa chỉ, giờ làm việc (Admin → Nội dung chung).
- Đội ngũ và dự án (dự án mẫu ghi "Bản trình diễn").
- Ba trang chính sách: bản nháp, cần người có chuyên môn pháp lý duyệt.

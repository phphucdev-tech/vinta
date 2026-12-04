# VINTA

[![CI](https://github.com/phphucdev-tech/vinta/actions/workflows/ci.yml/badge.svg)](https://github.com/phphucdev-tech/vinta/actions/workflows/ci.yml)

Website bán dịch vụ làm website, chatbot và tự động hóa cho shop nhỏ, đang chạy thật tại **[vinta.asia](https://vinta.asia)**.

Khách xem dịch vụ, tự ước giá, đặt đơn, cọc hoặc trả đủ qua PayOS (VietQR), tra cứu tiến độ, và hỏi trợ lý AI VinTAI. Chủ site sửa toàn bộ nội dung, giá, đơn hàng trong trang quản trị.

| Trang chủ | Bảng giá | VinTAI trên điện thoại |
| --- | --- | --- |
| ![Trang chủ](docs/screenshots/home.webp) | ![Bảng giá](docs/screenshots/pricing.webp) | ![VinTAI](docs/screenshots/vintai-mobile.webp) |

## Điểm chính

- **Đặt đơn và thanh toán thật**: cọc 30% hoặc trả đủ qua PayOS. Giá và tiền cọc tính lại trên server. Webhook kiểm tra chữ ký và ghi nhận mỗi khoản đúng một lần; vòng đối soát 5 phút/lần bắt các webhook bị lỡ; trang kết quả không tin tham số trên URL.
- **Trợ lý AI VinTAI**: trả lời về dịch vụ, giá, quy trình từ dữ liệu thật trong CSDL. Model chỉ được chọn một trong ba hành động: trả lời, xin số điện thoại (lưu thành lead), hoặc chuyển sang Zalo. Khi một model hết hạn mức, tự chuyển sang model kế tiếp (Groq, rồi Cloudflare Workers AI).
- **Song ngữ** Việt/Anh với next-intl; metadata, sitemap, ảnh Open Graph, JSON-LD.
- **Trang quản trị**: đơn hàng (báo giá, đổi trạng thái, ghi chú, xuất CSV), lead, dịch vụ và bảng giá, FAQ, blog, dự án, cài đặt chung, tải ảnh.
- **Tài khoản khách**: đăng ký, đăng nhập, quên mật khẩu qua email, tra cứu đơn bằng mã đơn kèm email hoặc số điện thoại.

## Kiến trúc

```mermaid
flowchart LR
  U[Trình duyệt] -->|HTTPS| CF[Cloudflare]
  CF -->|Tunnel| APP[Next.js 16 standalone<br/>Docker trên VPS]
  APP --> DB[(SQLite + Drizzle)]
  APP -->|tạo link, đối soát| PAYOS[PayOS]
  PAYOS -->|webhook có chữ ký| APP
  APP -->|chat| AI[Groq / Workers AI]
  APP --> MAIL[SMTP + Telegram<br/>báo đơn mới]
  DB -->|backup hằng đêm, mã hóa| R2[(Cloudflare R2)]
```

- Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · next-intl
- SQLite (better-sqlite3 + Drizzle, migration SQL) · Auth.js (email + mật khẩu, argon2)
- PayOS · Nodemailer · Telegram Bot API · Groq / Cloudflare Workers AI
- Vitest · Playwright · GitHub Actions · Docker · Cloudflare Tunnel

## Bảo mật

- Mọi dữ liệu vào đều qua Zod; mật khẩu băm argon2; cookie phiên httpOnly, `SameSite=Lax`.
- Server Actions và route upload kiểm tra Origin (chống CSRF). Ảnh tải lên được nhận diện theo nội dung tệp, không nhận SVG. File CSV xuất ra vô hiệu hóa công thức do khách gõ vào.
- Giới hạn tần suất theo IP thật của khách (`CF-Connecting-IP`, không tin header khách tự gửi) cho đăng nhập, form và chatbot; chatbot có thêm trần số câu hỏi mỗi ngày cho cả site.
- Header bảo mật (CSP, HSTS, X-Frame-Options...) trong `next.config.ts`.
- Khóa bí mật chỉ nằm trong `.env`. CI quét secret bằng gitleaks trên toàn bộ lịch sử; GitHub Actions ghim theo SHA, Dependabot cập nhật hằng tuần.

## Kiểm thử và CI

| Loại | Nội dung |
| --- | --- |
| Unit (Vitest) | tính giá, mã đơn, chữ ký PayOS, lấy IP khách, VinTAI (đọc trả lời model, chuyển model dự phòng, giới hạn lịch sử) |
| Integration (Vitest, SQLite trong RAM) | đặt đơn, webhook đúng/sai chữ ký/trùng lặp, đối soát khi mất webhook, link hết hạn, báo giá và đổi trạng thái đơn, form quản trị |
| E2E (Playwright) | trang public, đặt đơn đến thanh toán (PayOS giả lập), quản trị đơn, chatbot |

Mỗi pull request chạy lint, typecheck, unit/integration, build, e2e và quét secret. Merge vào `main` thì build Docker image và đẩy lên GHCR.

## Chạy trên máy

Yêu cầu Node 24.

```sh
npm ci
cp .env.example .env          # điền AUTH_SECRET (openssl rand -base64 48), ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:seed               # tạo CSDL, dữ liệu mẫu và tài khoản admin
npm run dev                   # http://localhost:3000
```

`PAYOS_MODE=mock` (mặc định) không gọi PayOS: nút thanh toán mở trang giả lập và gửi webhook có chữ ký thật. Để trống `SMTP_HOST` thì email chỉ ghi log. Không có `GROQ_API_KEY` thì VinTAI báo bận và đưa link Zalo.

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Build và chạy bản standalone |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit + integration |
| `npm run test:e2e` | Playwright trên bản build, CSDL riêng, PayOS giả lập |
| `npm run db:backup` | Sao lưu SQLite trực tuyến |
| `npm run db:generate` | Tạo migration sau khi sửa `src/server/db/schema.ts` |

## Cấu trúc

```
src/app/[locale]/      trang public song ngữ (dịch vụ, bảng giá, blog, đặt đơn, tài khoản…)
src/app/admin/         trang quản trị
src/app/actions/       server actions (đặt đơn, đăng nhập, admin)
src/app/api/           webhook PayOS, cron đối soát, health, VinTAI, Auth.js
src/server/            nghiệp vụ: đơn hàng, thanh toán, email, VinTAI, giới hạn tần suất
src/lib/               tính giá, mã đơn, validation (dùng chung client/server)
src/components/        giao diện; vintai/ là widget chatbot
messages/              chuỗi giao diện vi/en
drizzle/               migration SQL
tests/                 unit, integration, e2e
```

## Triển khai

Docker image build trong CI, VPS chỉ kéo image về chạy. Cloudflare Tunnel đưa traffic vào nên VPS không mở cổng web ra Internet. CSDL được sao lưu hằng đêm, mã hóa rồi đẩy lên Cloudflare R2, đã diễn tập khôi phục. Chi tiết: [docs/deploy.md](docs/deploy.md); luồng thanh toán: [docs/payos-webhook.md](docs/payos-webhook.md).

## Giấy phép

Mã nguồn công khai để tham khảo, không cấp quyền sử dụng lại. Xem [LICENSE](LICENSE).

# Kết nối PayOS

## 1. Lấy khóa

my.payos.vn → Kênh thanh toán → chọn kênh → **Thông tin tích hợp**. Chép 3 giá trị vào `.env` trên máy chủ (không bao giờ commit):

```
PAYOS_MODE=live
PAYOS_CLIENT_ID=...
PAYOS_API_KEY=...
PAYOS_CHECKSUM_KEY=...
```

Khởi động lại app: `docker compose up -d`. Admin → Cấu hình máy chủ phải báo "PayOS: thật, đủ khóa".

## 2. Đăng ký webhook

Cùng trang Thông tin tích hợp, ô **Webhook URL**:

```
https://vinta.store/api/payos/webhook
```

Bấm lưu. PayOS gửi một sự kiện thử có chữ ký; app trả 200 vì mã đơn thử không tồn tại (ghi `unknown_payment` trong nhật ký). Nếu PayOS báo lỗi:

- 503 `not_configured`: thiếu `PAYOS_CHECKSUM_KEY` trong `.env`.
- 400 `invalid_signature`: checksum key trong `.env` không khớp kênh đang cấu hình.
- Không kết nối được: DNS/HTTPS chưa xong, thử `curl -I https://vinta.store/api/health`.

## 3. Cách app xử lý tiền về

1. Khách bấm thanh toán → app tạo link PayOS (mã `orderCode` riêng cho từng lần trả) và chuyển khách sang trang VietQR.
2. PayOS gọi webhook. App kiểm tra chữ ký HMAC-SHA256 trên trường `data` bằng `PAYOS_CHECKSUM_KEY`, rồi ghi nhận khoản trả **một lần duy nhất**: webhook gửi lại hay đối soát chạy trùng đều không cộng tiền hai lần.
3. Trang `/payment/success` không tin tham số trên URL: nó đọc trạng thái trong database, nếu giao dịch còn chờ thì tự hỏi PayOS.
4. Vòng đối soát chạy mỗi 5 phút cho các link còn chờ (phòng khi webhook bị lỡ), link hết hạn được đánh dấu `expired`.

Mọi lần gọi webhook (kể cả chữ ký sai) nằm ở Admin → Giao dịch PayOS → Nhật ký webhook.

## 4. Kiểm tra không tốn tiền

Trên máy dev giữ `PAYOS_MODE=mock`: link thanh toán mở trang `/payos-mock`, nút "Giả lập thanh toán thành công" tạo webhook có chữ ký thật và đi qua đúng đường xử lý như PayOS. Test tự động (`npm test`, `npm run test:e2e`) luôn chạy ở chế độ mock.

Lần thanh toán thật đầu tiên trên production: đặt một đơn tên miền giá thấp nhất, trả bằng VietQR, kiểm tra đơn chuyển "Đã cọc"/"Đã trả" và có dòng `applied` trong nhật ký webhook, rồi hoàn tiền trong my.payos.vn nếu cần.

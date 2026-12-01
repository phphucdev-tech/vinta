# VINTA - bộ nhận diện thương hiệu (bản đề xuất 01, 12/2026)

VINTA = **VI**ệt **N**am **T**ự động hó**A**. Website tạm: VINTA.STORE.

Trạng thái: **đề xuất, chưa chốt**. Sau khi chọn phương án sẽ chỉ giữ lại file của phương án đó.
Xem toàn bộ bảng nhận diện: mở `brand-board.html` trong trình duyệt.

## Logo (`logo/`)
| Phương án | File |
|---|---|
| 1. Chữ thuần, chấm "i" vàng (đề xuất) | `vinta-concept1-wordmark.svg`, `-reverse.svg` (nền tối/xanh), `-mono.svg` (in một màu), `vinta-favicon.svg` |
| 2. Biểu tượng V dấu tích | `vinta-concept2-lockup.svg`, `vinta-concept2-lockup-reverse.svg`, `vinta-concept2-icon.svg` |
| 3. Tem xanh, gạch A vàng | `vinta-concept3-badge.svg`, `vinta-concept3-wordmark.svg` |

Chữ trong logo là hình vẽ (path), không phụ thuộc font.

## Màu
| Tên | Hex | Dùng cho |
|---|---|---|
| Xanh VINTA | `#1D3FD8` | Màu chính: logo, nút, liên kết |
| Mực | `#0B1433` | Chữ chính, nền tối |
| Nắng | `#FFC72C` | Điểm nhấn nhỏ. Không dùng làm chữ trên nền trắng (1.56:1) |
| Nền | `#F5F7FD` | Nền trang |
| Trắng | `#FFFFFF` | Thẻ, khung |
| Xám chữ | `#5C6687` | Chữ phụ |

```css
:root{--vt-blue:#1D3FD8;--vt-ink:#0B1433;--vt-sun:#FFC72C;--vt-bg:#F5F7FD;--vt-white:#FFFFFF;--vt-muted:#5C6687}
```

## Chữ
Be Vietnam Pro (Google Fonts, có subset tiếng Việt): 900 in hoa cho tiêu đề, 400/500 cho nội dung. Dự phòng: Inter, font hệ thống.

## Quy tắc logo
- Khoảng trống quanh logo >= cạnh chấm vàng (khoảng 1/4 chiều cao chữ).
- Rộng tối thiểu 80 px (màn hình), 20 mm (in). Dưới 32 px dùng `vinta-favicon.svg`.
- Không kéo giãn, xoay, đổi màu, đổ bóng, thêm chuyển màu, đặt trên nền rối, hay gõ lại bằng font khác.

## Slogan và giọng văn
- Chính: "Việc lặp lại, để VINTA lo." (EN: Leave the busywork to VINTA.)
- Phụ: "Tự động hóa, dễ như nhắn tin." / "Đơn giản hóa công nghệ, bứt phá hiệu suất."
- Xưng "VINTA", gọi "bạn". Câu ngắn, nói lợi ích thay vì tên công nghệ, ghi rõ "giá cơ bản" và "đặt cọc".

# VINTA - bộ nhận diện thương hiệu (bản chốt 02, 12/2026)

VINTA = **VI**ệt **N**am **T**ự động hó**A**. Website tạm: VINTA.STORE.

Trạng thái: **đã chốt hướng "Vòng lặp mở"**. Ba phương án của bản đề xuất 01 (chữ khối xanh, chấm vàng) đã bỏ; file cũ còn trong lịch sử git.
Xem toàn bộ bảng nhận diện: mở `brand-board.html` trong trình duyệt.

## Ý tưởng
Một nét chạy vào, quay hai vòng rồi đi thẳng ra thành mũi tên. Hai vòng là việc lặp lại mỗi ngày của chủ shop, mũi tên là lúc VINTA nhận việc đó đi. Hình nói đúng slogan "Việc lặp lại, để VINTA lo."

Nét dẫn của biểu tượng nằm trên đường chân chữ VINTA, nên khi ghép logo, hình và chữ đứng chung một dòng.

## Logo (`logo/`)
| File | Dùng khi |
|---|---|
| `vinta-lockup.svg` | Logo chính trên nền sáng: biểu tượng Mâm xôi, chữ Mực |
| `vinta-lockup-reverse.svg` | Nền Mâm xôi, nền Mực, ảnh tối: toàn bộ trắng |
| `vinta-lockup-mono.svg` | In một màu (con dấu, hóa đơn in nhiệt): toàn bộ Mực |
| `vinta-mark.svg`, `-reverse`, `-mono` | Chỉ biểu tượng, khi chỗ hẹp hoặc chữ VINTA đã có gần đó |
| `vinta-wordmark.svg`, `-reverse` | Chỉ chữ, khi biểu tượng đã có gần đó |
| `vinta-app-icon.svg` | Ảnh đại diện Zalo OA, Fanpage, biểu tượng ứng dụng (cắt tròn vẫn đủ) |
| `vinta-favicon.svg` | Favicon và mọi chỗ từ 32 px trở xuống (nét dày hơn) |

Chữ trong logo là hình vẽ (path) từ Lexend 700, đã áp kerning của font (cặp T-A), không phụ thuộc font cài trên máy.

## Màu
| Tên | Hex | Dùng cho |
|---|---|---|
| Mâm xôi | `#C8174F` | Màu chính: biểu tượng, nút, liên kết, điểm nhấn |
| Mực | `#1E1424` | Chữ chính, chữ logo, nền tối |
| Hồng sữa | `#FBE9EF` | Nền nhãn trạng thái, ô nổi bật |
| Nền | `#FAF6F7` | Nền trang |
| Trắng | `#FFFFFF` | Thẻ, khung nội dung |
| Xám chữ | `#6A5D68` | Chữ phụ, chú thích |

Tương phản (WCAG): Mâm xôi trên Trắng 5.69:1 (AA), Mực trên Nền 16.59:1, Xám chữ trên Nền 5.80:1, Mâm xôi trên Hồng sữa 4.88:1. Mâm xôi trên Mực chỉ 3.13:1: không dùng làm chữ thường trên nền tối.

```css
:root{--vt-rasp:#C8174F;--vt-ink:#1E1424;--vt-blush:#FBE9EF;--vt-bg:#FAF6F7;--vt-white:#FFFFFF;--vt-muted:#6A5D68}
```

## Chữ
Lexend (Google Fonts, có subset tiếng Việt) cho mọi thứ: 700 cho tiêu đề, 600 cho tiêu đề thẻ, 400/500 cho nội dung. Tiêu đề viết hoa chữ đầu câu, không viết hoa cả dòng. Dự phòng: Be Vietnam Pro, rồi font hệ thống.

## Quy tắc logo
- Khoảng trống quanh logo >= nửa chiều cao chữ VINTA.
- Logo ghép rộng tối thiểu 96 px (màn hình), 24 mm (in). Nhỏ hơn thì chỉ dùng biểu tượng; từ 32 px trở xuống dùng `vinta-favicon.svg`.
- Chuyển động: nét hiện dần từ trái sang phải, một lần, dưới 1 giây. Không lặp vô hạn.
- Không kéo giãn, xoay, đổi màu, tô chuyển màu, đổ bóng, thêm hoặc bớt vòng, đặt trên nền rối, hay gõ lại chữ bằng font khác.

## Slogan và giọng văn
- Chính: "Việc lặp lại, để VINTA lo." (EN: Leave the busywork to VINTA.)
- Phụ: "Tự động hóa, dễ như nhắn tin." / "Đơn giản hóa công nghệ, bứt phá hiệu suất."
- Xưng "VINTA", gọi "bạn". Câu ngắn, nói lợi ích thay vì tên công nghệ, ghi rõ "giá cơ bản" và "đặt cọc".

## Việc còn mở
- Tra tên VINTA trên cơ sở dữ liệu nhãn hiệu của Cục Sở hữu trí tuệ trước khi in ấn hoặc đăng ký Zalo OA.
- Xuất PNG (512, 192, 180 px) từ `vinta-app-icon.svg` khi cần cho Zalo/Facebook/iOS.

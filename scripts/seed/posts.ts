export interface SeedCategory {
  slug: string;
  nameVi: string;
  nameEn: string;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  { slug: "tu-dong-hoa", nameVi: "Tự động hóa", nameEn: "Automation" },
  { slug: "website", nameVi: "Website & tên miền", nameEn: "Websites & domains" },
  { slug: "lam-viec-voi-vinta", nameVi: "Làm việc với VINTA", nameEn: "Working with VINTA" },
];

export interface SeedPost {
  slug: string;
  categorySlug: string;
  titleVi: string;
  titleEn: string;
  excerptVi: string;
  excerptEn: string;
  bodyVi: string;
  bodyEn: string;
  /** Days before the seed run, so posts keep a stable order. */
  ageDays: number;
  /** Generated sticker art in public/illustrations. */
  coverUrl: string;
}

export const SEED_POSTS: SeedPost[] = [
  {
    slug: "5-viec-shop-nho-nen-tu-dong-truoc",
    coverUrl: "/illustrations/blog-automation.webp",
    categorySlug: "tu-dong-hoa",
    titleVi: "5 việc một shop nhỏ nên tự động hóa trước tiên",
    titleEn: "5 jobs a small shop should automate first",
    excerptVi: "Không phải việc gì cũng đáng tự động. Đây là năm việc lặp lại nhiều nhất, dễ làm nhất và ít rủi ro nhất để bắt đầu.",
    excerptEn: "Not every job is worth automating. These five repeat the most, are the easiest to set up and carry the least risk.",
    ageDays: 3,
    bodyVi: `Chủ shop hay hỏi VINTA: "Tự động hóa cái gì trước?" Câu trả lời thường không phải là tính năng hào nhoáng nhất, mà là việc bạn đang làm đi làm lại mỗi ngày.

Một cách chọn đơn giản: việc nào **lặp lại nhiều lần mỗi ngày**, **làm theo cùng một cách** và **sai thì sửa được**, việc đó nên tự động trước.

## 1. Trả lời câu hỏi lặp lại

Giá bao nhiêu, ship mấy ngày, còn size không, địa chỉ ở đâu. Những câu này chiếm phần lớn tin nhắn của shop online. Chatbot nạp bảng giá và chính sách của shop trả lời được ngay, kể cả lúc nửa đêm.

Điều quan trọng: chatbot phải **biết khi nào không biết**. Câu nằm ngoài dữ liệu thì chuyển cho người, không tự đoán.

## 2. Chép đơn vào một chỗ

Đơn đến từ Messenger, Zalo, website, mỗi kênh một kiểu. Một workflow gom đơn về cùng một Google Sheets, đủ cột tên, số điện thoại, sản phẩm, tổng tiền và giờ đặt. Bạn bỏ được bước chép tay, cũng bỏ được lỗi gõ nhầm số điện thoại.

## 3. Xác nhận thanh toán

Khi khách chuyển khoản qua VietQR, cổng thanh toán gửi thông báo về hệ thống. Đơn tự chuyển sang "đã thanh toán" và khách nhận email xác nhận. Không còn cảnh mở app ngân hàng dò từng giao dịch.

## 4. Nhắc lịch hẹn

Tiệm tóc, spa, phòng khám, lớp học: khách quên lịch là mất một khung giờ. Tin nhắc tự gửi trước giờ hẹn, khách bấm xác nhận hoặc huỷ, bạn biết trước để xếp người khác vào.

## 5. Báo cáo cuối ngày

Tổng đơn, tổng tiền, sản phẩm bán chạy, gửi về Telegram hoặc email lúc 21 giờ. Bạn nhìn một tin là biết hôm nay ra sao.

## Việc nên để người làm

Xử lý khiếu nại, tư vấn đơn hàng giá trị lớn, thương lượng với đối tác. Tự động hóa giúp bạn có thời gian cho những việc này, không thay bạn làm chúng.

Muốn biết shop mình nên bắt đầu từ việc nào, bạn [để lại số điện thoại](/contact), VINTA gọi lại khảo sát.`,
    bodyEn: `Shop owners often ask VINTA: "What should we automate first?" The answer is rarely the flashiest feature. It is the job you repeat every single day.

A simple filter: if a job **repeats many times a day**, **is done the same way each time** and **can be fixed if it goes wrong**, automate it first.

## 1. Answering repeated questions

How much, how long is shipping, do you have this size, where are you. These make up most of an online shop's messages. A chatbot loaded with your price list and policies answers instantly, even at midnight.

The key is that the chatbot must **know when it doesn't know**. Anything outside its data goes to a person instead of a guess.

## 2. Copying orders into one place

Orders arrive from Messenger, Zalo and the website, each in its own format. A workflow collects them into one Google Sheet with name, phone, product, total and time. You drop the manual copying and the mistyped phone numbers with it.

## 3. Confirming payments

When a customer pays by VietQR, the payment gateway notifies your system. The order switches to "paid" and the customer gets a confirmation email. No more scrolling through the banking app to match transfers.

## 4. Appointment reminders

Salons, spas, clinics, classes: a forgotten appointment is a wasted slot. A reminder goes out before the appointment, the customer confirms or cancels, and you know in time to fill the slot.

## 5. End-of-day report

Order count, revenue and best sellers sent to Telegram or email at 9 pm. One message tells you how the day went.

## Jobs to leave to people

Handling complaints, advising on large orders, negotiating with partners. Automation frees up time for these; it does not do them for you.

To find out where your shop should start, [leave your number](/en/contact) and VINTA will call for a survey.`,
  },
  {
    slug: "gia-mat-bang-va-coc-30",
    coverUrl: "/illustrations/blog-pricing.webp",
    categorySlug: "lam-viec-voi-vinta",
    titleVi: "Giá mặt bằng, giá chốt và khoản cọc 30%: VINTA tính tiền thế nào",
    titleEn: "Starting price, final price and the 30% deposit: how VINTA charges",
    excerptVi: "Vì sao trên web chỉ ghi “từ X đồng”, cọc 30% để làm gì, và vì sao tên miền lại phải trả đủ.",
    excerptEn: "Why the site only says “from X”, what the 30% deposit is for, and why domains are paid in full.",
    ageDays: 7,
    bodyVi: `Trên trang dịch vụ của VINTA, bạn sẽ thấy dòng "giá mặt bằng từ X đ". Bài này giải thích con số đó đến từ đâu và tiền của bạn đi qua những bước nào.

## Giá mặt bằng đến từ đâu

VINTA lấy giá niêm yết công khai của ít nhất hai đơn vị trên thị trường cho cùng phạm vi công việc, cộng 10%, rồi tính **mức giá học sinh, sinh viên: một nửa con số đó** cho phần việc VINTA tự làm. Ví dụ, landing page một trang trên thị trường niêm yết từ 2.800.000 đ, cộng 10% là 3.080.000 đ, nên giá mặt bằng của VINTA là **1.540.000 đ**. Tên miền, VPS, SSL là tiền trả cho nhà cung cấp nên giữ đúng giá của họ.

Mục nào chưa tìm đủ hai nguồn công khai để đối chiếu, VINTA ghi **"Báo giá sau khảo sát"** thay vì tự đặt một con số.

## Vì sao có giá chốt riêng

Hai shop cùng đặt "website bán hàng" có thể khác nhau rất nhiều: một shop 20 sản phẩm, một shop 2.000 sản phẩm với ba kho. Giá mặt bằng là mức sàn cho phạm vi chuẩn; sau khảo sát, VINTA gửi **giá chốt bằng văn bản** qua email.

## Khoản cọc 30%

Với dịch vụ làm theo dự án, bạn cọc 30% giá mặt bằng khi đặt. Khoản này giữ lịch làm việc và trả công khảo sát. Toàn bộ số đã cọc được **trừ vào giá chốt**.

Nếu bạn không đồng ý báo giá chốt và báo lại trong 7 ngày, VINTA hoàn cọc theo [chính sách hoàn cọc](/policies/refund).

## Vì sao tên miền, VPS, SSL phải trả đủ

Những mục này VINTA phải thanh toán cho nhà cung cấp ngay khi đăng ký, và nhà cung cấp không hoàn lại. Vì vậy VINTA thu đủ 100% khi đặt.

## Thanh toán phần còn lại

Khi bạn đồng ý giá chốt, VINTA cập nhật đơn. Bạn vào trang [tra cứu đơn](/order-lookup), nhập mã đơn và số điện thoại, rồi thanh toán phần còn lại bằng VietQR. Đơn tự chuyển sang "Đang thực hiện" khi tiền vào.`,
    bodyEn: `On VINTA's service pages you will see "starting from X". This post explains where that number comes from and the steps your money goes through.

## Where the starting price comes from

VINTA takes the publicly listed prices of at least two providers for the same scope of work, adds 10%, then charges **the student price: half of that figure** for the work VINTA does itself. For example, one-page landing pages are listed on the market from 2,800,000 VND; plus 10% is 3,080,000 VND, so VINTA's starting price is **1,540,000 VND**. Domains, VPS and SSL are paid to the provider, so they stay at the provider's price.

Where VINTA could not find two public sources to compare, the item says **"Quoted after survey"** instead of an invented number.

## Why there is a separate final price

Two shops ordering an "online shop" can be very different: one has 20 products, another has 2,000 products across three warehouses. The starting price is the floor for the standard scope; after the survey VINTA sends the **final price in writing** by email.

## The 30% deposit

For project work you pay 30% of the starting price when ordering. It reserves time on VINTA's schedule and covers the survey. Everything you deposit is **deducted from the final price**.

If you don't accept the final quote and tell VINTA within 7 days, the deposit is refunded under the [deposit refund policy](/en/policies/refund).

## Why domains, VPS and SSL are paid in full

VINTA pays the provider for these as soon as they are registered, and providers do not refund them. So VINTA charges 100% upfront.

## Paying the balance

Once you accept the final price, VINTA updates your order. Open [order tracking](/en/order-lookup), enter your order code and phone number, and pay the balance by VietQR. The order moves to "In progress" as soon as the money lands.`,
  },
  {
    slug: "chon-ten-mien-vn-hay-com",
    coverUrl: "/illustrations/blog-domain.webp",
    categorySlug: "website",
    titleVi: "Chọn tên miền .vn, .com.vn hay .com cho shop?",
    titleEn: "Should your shop use .vn, .com.vn or .com?",
    excerptVi: "So sánh ba đuôi tên miền phổ biến nhất cho shop Việt: giá năm đầu, thủ tục và khi nào nên chọn cái nào.",
    excerptEn: "Comparing the three most common domain extensions for Vietnamese shops: first-year price, paperwork and when to pick each.",
    ageDays: 12,
    bodyVi: `Tên miền là địa chỉ khách gõ để vào website của bạn. Ba đuôi phổ biến nhất với shop Việt là **.vn**, **.com.vn** và **.com**.

## Giá năm đầu tại VINTA

| Đuôi | Giá năm đầu |
|---|---|
| .com | 241.000 đ |
| .com.vn | 385.000 đ |
| .vn | 495.000 đ |

Giá tính từ giá niêm yết công khai của nhà đăng ký cộng 10%. Từ năm thứ hai, phí gia hạn theo giá của nhà đăng ký.

## Khi nào nên chọn .vn hoặc .com.vn

- Khách hàng chủ yếu ở Việt Nam.
- Bạn muốn khách nhìn tên miền là biết đây là doanh nghiệp Việt.
- Bạn sẵn sàng cung cấp giấy tờ chủ thể khi đăng ký theo quy định tên miền .vn.

.vn ngắn và dễ nhớ hơn; .com.vn rẻ hơn và thường còn trống tên đẹp.

## Khi nào nên chọn .com

- Bạn bán cho cả khách nước ngoài.
- Tên thương hiệu .com còn trống.
- Bạn muốn chi phí năm đầu thấp nhất.

## Mẹo đặt tên

- Ngắn, đọc lên là gõ được, tránh dấu gạch ngang.
- Kiểm tra tên trên Facebook, Zalo, sàn thương mại điện tử cùng lúc để thống nhất thương hiệu.
- Nếu ngân sách cho phép, giữ cả .vn và .com để tránh người khác đăng ký mất.

Tên miền VINTA đăng ký luôn **đứng tên bạn**, không đứng tên VINTA. Bạn có thể [đặt tên miền ngay](/services/domain) hoặc nhờ VINTA kiểm tra tên còn trống.`,
    bodyEn: `Your domain is the address customers type to reach your website. The three most common extensions for Vietnamese shops are **.vn**, **.com.vn** and **.com**.

## First-year prices at VINTA

| Extension | First year |
|---|---|
| .com | 241,000 VND |
| .com.vn | 385,000 VND |
| .vn | 495,000 VND |

Prices are registrars' public list prices plus 10%. From the second year, renewals follow the registrar's price.

## When to pick .vn or .com.vn

- Most of your customers are in Vietnam.
- You want people to see at a glance that you are a Vietnamese business.
- You can provide the owner documents that .vn registration rules require.

.vn is shorter and easier to remember; .com.vn is cheaper and nice names are more often still free.

## When to pick .com

- You also sell to customers abroad.
- Your brand name is still free as a .com.
- You want the lowest first-year cost.

## Naming tips

- Short, easy to type after hearing it, no hyphens.
- Check the name on Facebook, Zalo and marketplaces at the same time to keep the brand consistent.
- If the budget allows, keep both .vn and .com so nobody else registers them.

Domains registered by VINTA are always **in your name**, never VINTA's. You can [order a domain now](/en/services/domain) or ask VINTA to check whether a name is free.`,
  },
];

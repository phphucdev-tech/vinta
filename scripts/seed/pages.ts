/** Projects, team and policy copy. Team names, contact details and the address are editable sample data. */

export interface SeedProject {
  slug: string;
  titleVi: string;
  titleEn: string;
  clientVi: string;
  clientEn: string;
  summaryVi: string;
  summaryEn: string;
  resultVi: string;
  resultEn: string;
  tags: string;
  /** Generated sticker art in public/illustrations. */
  imageUrl: string;
}

export const SEED_PROJECTS: SeedProject[] = [
  {
    slug: "vinta-store",
    imageUrl: "/illustrations/project-store.webp",
    titleVi: "VINTA.STORE: website bán dịch vụ có cọc online",
    titleEn: "VINTA.STORE: a service shop with online deposits",
    clientVi: "VINTA (dự án nội bộ)",
    clientEn: "VINTA (in-house)",
    summaryVi:
      "Chính trang bạn đang xem: khách chọn dịch vụ, xem giá mặt bằng, cọc qua PayOS. Webhook xác thực chữ ký, đơn tự chuyển trạng thái, admin nhận email và Telegram.",
    summaryEn:
      "The site you are on: customers pick a service, see the starting price and pay a deposit through PayOS. Signed webhooks update orders automatically and admins get email and Telegram alerts.",
    resultVi: "Chạy trên VPS 1 vCPU / 1GB RAM, song ngữ Việt/Anh, quản trị toàn bộ nội dung trong trang admin.",
    resultEn: "Runs on a 1 vCPU / 1GB RAM VPS, bilingual Vietnamese/English, with every piece of content editable in admin.",
    tags: "Next.js,PayOS,SQLite",
  },
  {
    slug: "demo-bakery-chatbot",
    imageUrl: "/illustrations/project-bakery.webp",
    titleVi: "Bản trình diễn: chatbot tiệm bánh trên Zalo OA",
    titleEn: "Demo build: bakery chatbot on Zalo OA",
    clientVi: "Bản trình diễn",
    clientEn: "Demo build",
    summaryVi:
      "Chatbot trả lời giá, phí ship theo quận, nhận đơn và gửi mã VietQR. Đơn chốt ghi vào Google Sheets. Đây là bản dựng để bạn bấm thử, không phải dự án khách hàng.",
    summaryEn:
      "A chatbot that answers prices and delivery fees by district, takes orders and sends a VietQR code. Confirmed orders go to Google Sheets. This is a demo build to try, not a client project.",
    resultVi: "Nhắn VINTA để được gửi đường dẫn dùng thử.",
    resultEn: "Message VINTA for a link to try it.",
    tags: "Chatbot,Zalo OA,Google Sheets",
  },
  {
    slug: "demo-salon-booking",
    imageUrl: "/illustrations/project-salon.webp",
    titleVi: "Bản trình diễn: nhắc lịch hẹn cho tiệm tóc",
    titleEn: "Demo build: appointment reminders for a hair salon",
    clientVi: "Bản trình diễn",
    clientEn: "Demo build",
    summaryVi:
      "Workflow n8n đọc lịch hẹn từ Google Sheets, gửi tin nhắc trước giờ hẹn và ghi lại khách xác nhận hay huỷ. Đây là bản dựng để bạn xem thử, không phải dự án khách hàng.",
    summaryEn:
      "An n8n workflow reads appointments from Google Sheets, sends a reminder before each slot and records whether the customer confirmed or cancelled. A demo build to look at, not a client project.",
    resultVi: "Nhắn VINTA để xem bản chạy thử.",
    resultEn: "Message VINTA to see it running.",
    tags: "n8n,Google Sheets,Tự động hóa",
  },
];

export interface SeedTeamMember {
  name: string;
  roleVi: string;
  roleEn: string;
  bioVi: string;
  bioEn: string;
}

export const SEED_TEAM: SeedTeamMember[] = [
  {
    name: "Minh Anh",
    roleVi: "Phụ trách khảo sát & báo giá",
    roleEn: "Survey & quotes",
    bioVi: "Người gọi cho bạn sau khi bạn đặt. Ghi lại việc bạn đang làm tay và biến nó thành báo giá cụ thể.",
    bioEn: "The person who calls after you order. Writes down what you do by hand and turns it into a concrete quote.",
  },
  {
    name: "Quốc Bảo",
    roleVi: "Lập trình & tích hợp AI",
    roleEn: "Engineering & AI integration",
    bioVi: "Dựng website, chatbot và workflow, nối với Zalo OA, Fanpage, Google Sheets và cổng thanh toán.",
    bioEn: "Builds the websites, chatbots and workflows and connects them to Zalo OA, Facebook Pages, Google Sheets and payment gateways.",
  },
  {
    name: "Thu Hà",
    roleVi: "Hướng dẫn & hỗ trợ sau bàn giao",
    roleEn: "Training & after-handover support",
    bioVi: "Ngồi cùng bạn và nhân viên tới khi mọi người tự dùng được. Nhận báo lỗi trong 12 tháng bảo hành.",
    bioEn: "Sits with you and your staff until everyone can run it alone. Takes bug reports during the 12-month warranty.",
  },
];

export const SEED_POLICIES = {
  updatedOn: "02/12/2026",
  privacy: {
    vi: `## Thông tin VINTA thu thập

Khi bạn đặt dịch vụ, đăng ký tài khoản hoặc gửi form liên hệ, VINTA lưu: họ tên, số điện thoại, email, tên công ty, nội dung bạn mô tả và thông tin xuất hoá đơn (nếu có).

VINTA **không** lưu số thẻ, số tài khoản ngân hàng hay mã OTP. Thanh toán diễn ra trên trang PayOS.

## VINTA dùng thông tin để làm gì

- Liên hệ khảo sát, gửi báo giá và cập nhật tiến độ đơn.
- Gửi email xác nhận thanh toán và hoá đơn.
- Không bán, không chia sẻ thông tin của bạn cho bên thứ ba vì mục đích quảng cáo.

## Lưu trữ và bảo mật

Dữ liệu lưu trên máy chủ của VINTA, mật khẩu được băm một chiều, kết nối qua HTTPS. Chỉ người phụ trách dự án của bạn được xem đơn.

## Quyền của bạn

Bạn có thể yêu cầu xem, sửa hoặc xoá thông tin cá nhân bằng cách gửi email tới địa chỉ ở trang Liên hệ.`,
    en: `## What VINTA collects

When you order, create an account or send the contact form, VINTA stores your name, phone number, email, company name, the requirements you describe and invoice details (if any).

VINTA does **not** store card numbers, bank account numbers or OTP codes. Payment happens on the PayOS page.

## How VINTA uses it

- To call for the survey, send quotes and update you on order progress.
- To email payment confirmations and invoices.
- VINTA does not sell or share your details with third parties for advertising.

## Storage and security

Data is stored on VINTA's server, passwords are one-way hashed and connections use HTTPS. Only the people working on your project can see your order.

## Your rights

You can ask to see, correct or delete your personal data by emailing the address on the Contact page.`,
  },
  terms: {
    vi: `## Giá mặt bằng và giá chốt

Giá trên website là **giá mặt bằng**: mức thấp nhất cho phạm vi chuẩn của từng dịch vụ. Giá chốt được VINTA gửi bằng email sau khảo sát và chỉ có hiệu lực khi bạn đồng ý.

## Đặt cọc và thanh toán

- Dịch vụ làm theo dự án: cọc 30% (hoặc tỷ lệ ghi trên trang dịch vụ) khi đặt; phần còn lại thanh toán sau khi bạn đồng ý báo giá chốt.
- Tên miền, VPS, SSL, hosting, phí nền tảng: thanh toán đủ 100% khi đặt.
- Giá chưa gồm VAT.

## Bàn giao và bảo hành

VINTA bàn giao mã nguồn, tài khoản quản trị và tài liệu hướng dẫn. Lỗi phát sinh từ mã nguồn do VINTA viết được sửa miễn phí trong 12 tháng kể từ ngày bàn giao.

## Trách nhiệm của khách hàng

Bạn cung cấp nội dung, hình ảnh, dữ liệu đúng sự thật và có quyền sử dụng. VINTA không chịu trách nhiệm với nội dung do khách hàng cung cấp.`,
    en: `## Starting price and final price

Prices on this website are **starting prices**: the floor for each service's standard scope. VINTA emails the final price after the survey, and it only applies once you accept it.

## Deposits and payment

- Project work: a 30% deposit (or the rate shown on the service page) when ordering; the balance after you accept the final quote.
- Domains, VPS, SSL, hosting and platform fees: paid 100% when ordering.
- Prices exclude VAT.

## Handover and warranty

VINTA hands over the source code, admin accounts and documentation. Defects in code VINTA wrote are fixed free of charge for 12 months from handover.

## Your responsibilities

You provide truthful content, images and data that you have the right to use. VINTA is not responsible for content supplied by the customer.`,
  },
  refund: {
    vi: `## Khi nào được hoàn cọc

- **Hoàn 100% cọc** nếu VINTA không gửi báo giá chốt trong 5 ngày làm việc kể từ khi nhận cọc.
- **Hoàn 100% cọc** nếu bạn không đồng ý báo giá chốt và báo lại trong 7 ngày kể từ khi nhận báo giá.
- Sau khi bạn đồng ý báo giá và VINTA bắt đầu thiết kế, khoản cọc không hoàn lại.

## Không hoàn lại

Tên miền, VPS, SSL, hosting và phí nền tảng đã đăng ký với nhà cung cấp không hoàn lại được.

## Cách yêu cầu

Gửi email hoặc nhắn Zalo kèm mã đơn (dạng VT-261202-K7QM). VINTA hoàn tiền vào tài khoản đã chuyển trong 7 ngày làm việc.`,
    en: `## When the deposit is refunded

- **100% refund** if VINTA does not send a final quote within 5 working days of receiving your deposit.
- **100% refund** if you do not accept the final quote and tell VINTA within 7 days of receiving it.
- Once you accept the quote and VINTA starts design work, the deposit is non-refundable.

## Non-refundable

Domains, VPS, SSL, hosting and platform fees already registered with a provider cannot be refunded.

## How to ask

Email or message on Zalo with your order code (like VT-261202-K7QM). VINTA refunds to the paying account within 7 working days.`,
  },
};

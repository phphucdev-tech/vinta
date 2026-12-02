/**
 * Service catalogue seed. Prices come from research/bang-gia-nen-vinta.md (market × 1.10, accessed 02/12/2026).
 * Work VINTA does itself is priced at the student (HSSV) level: half of that figure, decided 02/12/2026.
 * Pass-through costs (domain, VPS, SSL, hosting, chatbot platform fee) stay at provider price.
 * basePrice null = "Báo giá sau khảo sát": fewer than two public sources were found, so no number is invented.
 * unitPrice 0 on a quantity/addon option means that extra is also quoted after the survey.
 */

export interface SeedChoice {
  key: string;
  labelVi: string;
  labelEn: string;
  priceDelta: number;
}

export interface SeedOption {
  kind: "tier" | "quantity" | "addon";
  key: string;
  labelVi: string;
  labelEn: string;
  helpVi?: string;
  helpEn?: string;
  unitPrice?: number;
  included?: number;
  minQty?: number;
  maxQty?: number;
  choices?: SeedChoice[];
}

export interface SeedService {
  slug: string;
  category: "ai" | "operations" | "infrastructure";
  nameVi: string;
  nameEn: string;
  summaryVi: string;
  summaryEn: string;
  bodyVi: string;
  bodyEn: string;
  basePrice: number | null;
  unitVi: string;
  unitEn: string;
  requiresFullPayment?: boolean;
  deliveryVi: string;
  deliveryEn: string;
  options: SeedOption[];
}

export const SEED_SERVICES: SeedService[] = [
  {
    slug: "website",
    category: "ai",
    nameVi: "Website & landing page",
    nameEn: "Website & landing page",
    summaryVi: "Landing page bán một sản phẩm, website giới thiệu công ty hoặc web bán hàng có giỏ hàng.",
    summaryEn: "A one-product landing page, a company website or an online shop with a cart.",
    bodyVi: `Ba gói, chọn theo việc bạn cần website làm:

- **Landing page 1 trang**: một sản phẩm hoặc một chương trình, có form để khách để lại số điện thoại.
- **Website giới thiệu (khoảng 5 trang)**: trang chủ, giới thiệu, dịch vụ, tin tức, liên hệ.
- **Website bán hàng**: danh mục, giỏ hàng, đơn hàng, quản lý sản phẩm.

Mọi gói đều chạy tốt trên điện thoại, có SSL và được hướng dẫn tự sửa nội dung. Trang thêm ngoài phạm vi gói báo giá sau khảo sát.`,
    bodyEn: `Three packages, picked by what the site needs to do:

- **One-page landing page**: one product or campaign, with a form for leaving a phone number.
- **Company website (about 5 pages)**: home, about, services, news, contact.
- **Online shop**: catalogue, cart, orders, product management.

Every package works well on phones, ships with SSL and comes with training so you can edit content yourself. Pages beyond the package are quoted after the survey.`,
    basePrice: 0,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "7–21 ngày tuỳ gói",
    deliveryEn: "7–21 days depending on the package",
    options: [
      {
        kind: "tier",
        key: "package",
        labelVi: "Gói website",
        labelEn: "Package",
        choices: [
          { key: "landing", labelVi: "Landing page 1 trang", labelEn: "One-page landing page", priceDelta: 1_540_000 },
          { key: "company", labelVi: "Website giới thiệu (~5 trang)", labelEn: "Company website (~5 pages)", priceDelta: 2_745_000 },
          { key: "shop", labelVi: "Website bán hàng", labelEn: "Online shop", priceDelta: 4_400_000 },
        ],
      },
      {
        kind: "quantity",
        key: "extra_pages",
        labelVi: "Số trang thêm ngoài gói",
        labelEn: "Extra pages beyond the package",
        helpVi: "Đơn giá trang thêm báo sau khảo sát.",
        helpEn: "Extra pages are priced after the survey.",
        unitPrice: 0,
        minQty: 0,
        maxQty: 30,
      },
    ],
  },
  {
    slug: "chatbot-ai",
    category: "ai",
    nameVi: "Chatbot AI đa kênh",
    nameEn: "Multi-channel AI chatbot",
    summaryVi: "Trả lời khách trên website, Fanpage Facebook và Zalo OA bằng chính bảng giá, chính sách của shop.",
    summaryEn: "Answers customers on your website, Facebook Page and Zalo OA using your own price list and policies.",
    bodyVi: `Chatbot được nạp bảng giá, chính sách đổi trả, giờ mở cửa của shop. Câu nào không chắc, chatbot chuyển cho nhân viên thay vì tự bịa.

Bạn chọn kênh khi đặt; VINTA khảo sát số câu hỏi mỗi ngày và nguồn dữ liệu rồi báo giá triển khai. Phí nền tảng chatbot hằng tháng tính riêng (xem mục Phí nền tảng chatbot).`,
    bodyEn: `The chatbot is loaded with your price list, return policy and opening hours. When it is unsure, it hands over to a staff member instead of making something up.

Pick the channels when ordering; VINTA surveys your daily question volume and data sources, then quotes the build. The monthly chatbot platform fee is billed separately (see Chatbot platform fee).`,
    basePrice: null,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "Báo sau khảo sát",
    deliveryEn: "Given after the survey",
    options: [
      { kind: "addon", key: "channel_web", labelVi: "Kênh website", labelEn: "Website channel", unitPrice: 0 },
      { kind: "addon", key: "channel_facebook", labelVi: "Kênh Fanpage Facebook", labelEn: "Facebook Page channel", unitPrice: 0 },
      { kind: "addon", key: "channel_zalo", labelVi: "Kênh Zalo OA", labelEn: "Zalo OA channel", unitPrice: 0 },
    ],
  },
  {
    slug: "ai-tools",
    category: "ai",
    nameVi: "Tool AI theo yêu cầu",
    nameEn: "Custom AI tools",
    summaryVi: "Tóm tắt văn bản, viết bài chuẩn SEO, xử lý ảnh hàng loạt, làm riêng cho quy trình của bạn.",
    summaryEn: "Document summaries, SEO article drafts, batch image processing, built around your workflow.",
    bodyVi: `Tool chạy trên trình duyệt, nhân viên bấm là dùng, không cần cài đặt. VINTA cấu hình theo mẫu văn bản, giọng văn và kích thước ảnh shop đang dùng.

Giá phụ thuộc khối lượng xử lý và mô hình AI phù hợp, nên VINTA báo giá sau khi xem dữ liệu mẫu của bạn.`,
    bodyEn: `The tools run in the browser, so staff just click and use them. VINTA configures them to the document templates, writing voice and image sizes your shop already uses.

Pricing depends on processing volume and the right AI model, so VINTA quotes after seeing a sample of your data.`,
    basePrice: null,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "Báo sau khảo sát",
    deliveryEn: "Given after the survey",
    options: [
      {
        kind: "tier",
        key: "tool",
        labelVi: "Loại tool",
        labelEn: "Tool type",
        choices: [
          { key: "summary", labelVi: "Tóm tắt văn bản", labelEn: "Document summaries", priceDelta: 0 },
          { key: "seo", labelVi: "Viết bài SEO", labelEn: "SEO article drafts", priceDelta: 0 },
          { key: "image", labelVi: "Xử lý ảnh", labelEn: "Image processing", priceDelta: 0 },
        ],
      },
    ],
  },
  {
    slug: "web-app",
    category: "ai",
    nameVi: "Web app quản lý",
    nameEn: "Management web app",
    summaryVi: "Bản MVP một luồng nghiệp vụ: nhân sự, kho, đơn hàng hoặc lịch hẹn, có phân quyền cơ bản.",
    summaryEn: "An MVP for one business flow: staff, stock, orders or appointments, with basic roles.",
    bodyVi: `Giá mặt bằng áp dụng cho một luồng nghiệp vụ, dữ liệu và phân quyền cơ bản. Thêm luồng, thêm báo cáo hoặc kết nối phần mềm khác thì VINTA báo giá chốt sau khảo sát.

Bạn sở hữu mã nguồn và dữ liệu. VINTA bàn giao kèm tài liệu và hướng dẫn 1-1.`,
    bodyEn: `The starting price covers one business flow with its data and basic roles. Extra flows, reports or integrations with other software are priced in the final quote after the survey.

You own the source code and data. VINTA hands over documentation and 1-on-1 training.`,
    basePrice: 13_750_000,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "4–8 tuần",
    deliveryEn: "4–8 weeks",
    options: [
      {
        kind: "tier",
        key: "module",
        labelVi: "Luồng nghiệp vụ chính",
        labelEn: "Main business flow",
        choices: [
          { key: "orders", labelVi: "Đơn hàng", labelEn: "Orders", priceDelta: 0 },
          { key: "stock", labelVi: "Kho", labelEn: "Stock", priceDelta: 0 },
          { key: "staff", labelVi: "Nhân sự", labelEn: "Staff", priceDelta: 0 },
          { key: "booking", labelVi: "Lịch hẹn", labelEn: "Appointments", priceDelta: 0 },
        ],
      },
    ],
  },
  {
    slug: "automation",
    category: "operations",
    nameVi: "Tự động hóa quy trình",
    nameEn: "Workflow automation",
    summaryVi: "Nối Facebook, Zalo, Google Sheets, email bằng n8n hoặc Make để đơn và báo cáo tự chạy.",
    summaryEn: "Connect Facebook, Zalo, Google Sheets and email with n8n or Make so orders and reports run themselves.",
    bodyVi: `Mỗi workflow là một việc lặp lại được làm tự động, ví dụ: đơn từ form web ghi vào Google Sheets rồi báo Telegram cho người đóng gói.

VINTA tính theo số workflow và độ phức tạp của từng cái, nên báo giá sau khi khảo sát quy trình thật của bạn.`,
    bodyEn: `Each workflow automates one repeated job, for example: a web form order is written to Google Sheets and the packer gets a Telegram alert.

VINTA prices by the number of workflows and the complexity of each, so the quote comes after surveying your real process.`,
    basePrice: null,
    unitVi: "workflow",
    unitEn: "workflow",
    deliveryVi: "Báo sau khảo sát",
    deliveryEn: "Given after the survey",
    options: [
      {
        kind: "quantity",
        key: "workflows",
        labelVi: "Số workflow dự kiến",
        labelEn: "Expected number of workflows",
        unitPrice: 0,
        minQty: 1,
        maxQty: 20,
      },
    ],
  },
  {
    slug: "payment-integration",
    category: "operations",
    nameVi: "Tích hợp thanh toán",
    nameEn: "Payment integration",
    summaryVi: "Gắn VietQR/PayOS hoặc MoMo vào website bạn đang có, đơn tự chuyển trạng thái khi khách trả tiền.",
    summaryEn: "Add VietQR/PayOS or MoMo to your existing website; orders update automatically when customers pay.",
    bodyVi: `VINTA tích hợp cổng thanh toán vào web có sẵn, cấu hình webhook để đơn tự cập nhật khi tiền vào và kiểm thử bằng môi trường thử của cổng trước khi chạy thật.

Mỗi website có nền tảng khác nhau, nên giá báo sau khi xem mã nguồn hoặc nền tảng bạn đang dùng.`,
    bodyEn: `VINTA integrates the gateway into your existing site, configures webhooks so orders update when money lands, and tests in the gateway's sandbox before going live.

Every site runs on a different platform, so the price comes after reviewing your code or platform.`,
    basePrice: null,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "Báo sau khảo sát",
    deliveryEn: "Given after the survey",
    options: [
      {
        kind: "tier",
        key: "gateway",
        labelVi: "Cổng thanh toán",
        labelEn: "Gateway",
        choices: [
          { key: "payos", labelVi: "VietQR / PayOS", labelEn: "VietQR / PayOS", priceDelta: 0 },
          { key: "momo", labelVi: "MoMo", labelEn: "MoMo", priceDelta: 0 },
        ],
      },
    ],
  },
  {
    slug: "crawler",
    category: "operations",
    nameVi: "Tool thu thập dữ liệu",
    nameEn: "Data collection tool",
    summaryVi: "Gom giá, sản phẩm, tin tuyển dụng từ nguồn công khai hợp pháp về một bảng tính.",
    summaryEn: "Collects prices, products or job posts from lawful public sources into one spreadsheet.",
    bodyVi: `VINTA chỉ thu thập từ nguồn công khai và tuân thủ điều khoản của trang nguồn. Trước khi làm, hai bên thống nhất danh sách nguồn, tần suất và trường dữ liệu.

Giá phụ thuộc số nguồn và cơ chế chống bot của từng trang, báo sau khảo sát.`,
    bodyEn: `VINTA only collects from public sources and follows each source site's terms. Before building, we agree on the source list, frequency and fields.

Pricing depends on the number of sources and each site's anti-bot measures, quoted after the survey.`,
    basePrice: null,
    unitVi: "dự án",
    unitEn: "project",
    deliveryVi: "Báo sau khảo sát",
    deliveryEn: "Given after the survey",
    options: [],
  },
  {
    slug: "coaching",
    category: "operations",
    nameVi: "Hướng dẫn 1-1",
    nameEn: "1-on-1 coaching",
    summaryVi: "Ngồi cùng bạn hoặc nhân viên, dạy dùng công cụ AI, Google Sheets, quản trị website.",
    summaryEn: "Sit with you or your staff to teach AI tools, Google Sheets or running your website.",
    bodyVi: `Mỗi buổi tập trung một việc cụ thể bạn muốn tự làm được. Có thể học trực tuyến hoặc tại cửa hàng trong khu vực VINTA hỗ trợ.

Đơn giá theo buổi báo sau khi VINTA biết nội dung và số người học.`,
    bodyEn: `Each session focuses on one concrete thing you want to be able to do yourself. Online or at your shop within VINTA's service area.

The per-session price is quoted once VINTA knows the topic and number of learners.`,
    basePrice: null,
    unitVi: "buổi",
    unitEn: "session",
    deliveryVi: "Lịch theo thoả thuận",
    deliveryEn: "Scheduled together",
    options: [
      { kind: "quantity", key: "sessions", labelVi: "Số buổi", labelEn: "Sessions", unitPrice: 0, minQty: 1, maxQty: 20 },
    ],
  },
  {
    slug: "domain",
    category: "infrastructure",
    nameVi: "Tên miền",
    nameEn: "Domain name",
    summaryVi: "Đăng ký .com, .com.vn hoặc .vn đứng tên bạn, VINTA trỏ sẵn về website.",
    summaryEn: "Register a .com, .com.vn or .vn in your name; VINTA points it at your website.",
    bodyVi: `Tên miền đăng ký đứng tên chủ thể của bạn. Giá là phí năm đầu; các năm sau gia hạn theo giá của nhà đăng ký.

Thu đủ 100% vì VINTA thanh toán cho nhà đăng ký ngay khi đặt.`,
    bodyEn: `The domain is registered in your name. Prices cover the first year; renewals follow the registrar's price.

Paid 100% upfront because VINTA pays the registrar as soon as you order.`,
    basePrice: 0,
    unitVi: "năm đầu",
    unitEn: "first year",
    requiresFullPayment: true,
    deliveryVi: "Trong ngày làm việc",
    deliveryEn: "Same working day",
    options: [
      {
        kind: "tier",
        key: "tld",
        labelVi: "Đuôi tên miền",
        labelEn: "Extension",
        choices: [
          { key: "com", labelVi: ".com", labelEn: ".com", priceDelta: 241_000 },
          { key: "comvn", labelVi: ".com.vn", labelEn: ".com.vn", priceDelta: 385_000 },
          { key: "vn", labelVi: ".vn", labelEn: ".vn", priceDelta: 495_000 },
        ],
      },
    ],
  },
  {
    slug: "vps",
    category: "infrastructure",
    nameVi: "VPS 1 vCPU / 1GB RAM",
    nameEn: "VPS 1 vCPU / 1GB RAM",
    summaryVi: "Máy chủ riêng nhỏ cho website, chatbot hoặc n8n, VINTA cài sẵn và theo dõi.",
    summaryEn: "A small private server for a website, chatbot or n8n, set up and monitored by VINTA.",
    bodyVi: `Cấu hình 1 vCPU, 1GB RAM, đủ cho một website vừa và nhỏ hoặc một bộ workflow n8n. VINTA cài hệ điều hành, tường lửa, sao lưu hằng ngày.

Thu đủ 100% theo số tháng bạn chọn.`,
    bodyEn: `1 vCPU and 1GB RAM, enough for a small to medium website or an n8n workflow set. VINTA installs the OS, firewall and daily backups.

Paid 100% upfront for the number of months you pick.`,
    basePrice: 88_000,
    unitVi: "tháng",
    unitEn: "month",
    requiresFullPayment: true,
    deliveryVi: "1 ngày làm việc",
    deliveryEn: "1 working day",
    options: [
      { kind: "quantity", key: "months", labelVi: "Số tháng", labelEn: "Months", unitPrice: 88_000, included: 1, minQty: 1, maxQty: 24 },
    ],
  },
  {
    slug: "ssl",
    category: "infrastructure",
    nameVi: "Chứng chỉ SSL DV",
    nameEn: "DV SSL certificate",
    summaryVi: "SSL trả phí xác thực tên miền cho 1 tên miền, VINTA cài và nhắc gia hạn.",
    summaryEn: "Paid domain-validated SSL for one domain, installed and renewal-tracked by VINTA.",
    bodyVi: `Phù hợp khi đối tác hoặc sàn yêu cầu chứng chỉ trả phí. Website VINTA làm đã có SSL miễn phí sẵn; bạn chỉ cần mục này khi có yêu cầu riêng.

Thu đủ 100%.`,
    bodyEn: `For when a partner or marketplace requires a paid certificate. Websites VINTA builds already ship with free SSL; you only need this for a specific requirement.

Paid 100% upfront.`,
    basePrice: 178_000,
    unitVi: "năm",
    unitEn: "year",
    requiresFullPayment: true,
    deliveryVi: "1–2 ngày làm việc",
    deliveryEn: "1–2 working days",
    options: [],
  },
  {
    slug: "hosting",
    category: "infrastructure",
    nameVi: "Hosting cơ bản",
    nameEn: "Basic hosting",
    summaryVi: "Hosting cho website giới thiệu hoặc landing page, năm đầu.",
    summaryEn: "Hosting for a company website or landing page, first year.",
    bodyVi: `Đủ cho website giới thiệu và landing page. Website bán hàng hoặc web app nên chạy trên VPS.

Thu đủ 100% cho năm đầu.`,
    bodyEn: `Enough for company websites and landing pages. Online shops and web apps should run on a VPS.

Paid 100% upfront for the first year.`,
    basePrice: 263_000,
    unitVi: "năm",
    unitEn: "year",
    requiresFullPayment: true,
    deliveryVi: "Trong ngày làm việc",
    deliveryEn: "Same working day",
    options: [],
  },
  {
    slug: "chatbot-platform",
    category: "infrastructure",
    nameVi: "Phí nền tảng chatbot",
    nameEn: "Chatbot platform fee",
    summaryVi: "Phí duy trì nền tảng chatbot theo tháng, trả trước tháng đầu.",
    summaryEn: "Monthly chatbot platform fee, first month paid upfront.",
    bodyVi: `Phí trả cho nền tảng chạy chatbot, tính theo tháng. Phạm vi kênh tuỳ nền tảng được chọn khi triển khai.

Thu đủ 100% phí tháng đầu khi đặt.`,
    bodyEn: `The fee for the platform that runs your chatbot, billed monthly. Channel coverage depends on the platform chosen during the build.

The first month is paid in full when ordering.`,
    basePrice: 330_000,
    unitVi: "tháng",
    unitEn: "month",
    requiresFullPayment: true,
    deliveryVi: "Kích hoạt cùng chatbot",
    deliveryEn: "Activated with the chatbot",
    options: [],
  },
  {
    slug: "maintenance",
    category: "infrastructure",
    nameVi: "Gói bảo trì website",
    nameEn: "Website maintenance plan",
    summaryVi: "Cập nhật, sao lưu, sửa lỗi và chỉnh nội dung nhỏ cho website trong 12 tháng.",
    summaryEn: "Updates, backups, fixes and small content edits for your website over 12 months.",
    bodyVi: `Dùng sau khi hết 12 tháng bảo hành, hoặc cho website không phải do VINTA làm. Gồm cập nhật bảo mật, sao lưu, kiểm tra lỗi định kỳ và chỉnh sửa nội dung nhỏ.

Cọc 30%, phần còn lại sau khi VINTA khảo sát website và báo giá chốt.`,
    bodyEn: `For after the 12-month warranty ends, or for sites VINTA did not build. Covers security updates, backups, regular checks and small content edits.

30% deposit; the rest after VINTA reviews the site and sends the final quote.`,
    basePrice: 4_620_000,
    unitVi: "năm",
    unitEn: "year",
    deliveryVi: "Bắt đầu trong 3 ngày làm việc",
    deliveryEn: "Starts within 3 working days",
    options: [],
  },
];

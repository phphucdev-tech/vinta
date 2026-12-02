export interface SeedFaq {
  groupKey: "general" | "payment" | "technical";
  questionVi: string;
  questionEn: string;
  answerVi: string;
  answerEn: string;
}

export const SEED_FAQS: SeedFaq[] = [
  {
    groupKey: "payment",
    questionVi: "Vì sao phải cọc 30%, và cọc có được trừ vào giá chốt không?",
    questionEn: "Why a 30% deposit, and is it deducted from the final price?",
    answerVi:
      "Khoản cọc giữ lịch làm việc cho dự án của bạn và trả công khảo sát. Toàn bộ số đã cọc được **trừ thẳng vào giá chốt**, bạn chỉ trả phần còn lại sau khi đồng ý báo giá.",
    answerEn:
      "The deposit reserves time on VINTA's schedule and covers the survey. Everything you deposit is **deducted from the final price**; you only pay the balance after accepting the quote.",
  },
  {
    groupKey: "payment",
    questionVi: "Nếu tôi không đồng ý với báo giá chốt thì sao?",
    questionEn: "What if I don't accept the final quote?",
    answerVi:
      "Bạn báo lại trong 7 ngày kể từ khi nhận báo giá, VINTA hoàn cọc theo [chính sách hoàn cọc](/policies/refund). Tên miền, VPS, SSL, hosting đã đăng ký thì không hoàn được vì VINTA đã trả nhà cung cấp.",
    answerEn:
      "Tell VINTA within 7 days of receiving the quote and the deposit is refunded under the [deposit refund policy](/en/policies/refund). Registered domains, VPS, SSL and hosting cannot be refunded because VINTA has already paid the provider.",
  },
  {
    groupKey: "payment",
    questionVi: "Thanh toán bằng cách nào? Có an toàn không?",
    questionEn: "How do I pay, and is it safe?",
    answerVi:
      "Bạn quét mã VietQR trên trang PayOS bằng app ngân hàng bất kỳ. Tiền vào thẳng tài khoản ngân hàng của VINTA, đơn tự cập nhật khi ngân hàng xác nhận. VINTA không lưu số thẻ hay thông tin tài khoản của bạn.",
    answerEn:
      "You scan a VietQR code on the PayOS page with any banking app. Money goes straight into VINTA's bank account and your order updates when the bank confirms. VINTA never stores your card or account details.",
  },
  {
    groupKey: "payment",
    questionVi: "Tôi cần hoá đơn VAT cho công ty, làm thế nào?",
    questionEn: "I need a VAT invoice for my company. How?",
    answerVi:
      "Khi đặt, bạn tick **Cần xuất hóa đơn** rồi điền tên công ty, mã số thuế, địa chỉ và email nhận hoá đơn. Giá trên web chưa gồm VAT.",
    answerEn:
      "When ordering, tick **I need a VAT invoice** and fill in the company name, tax code, address and invoice email. Website prices exclude VAT.",
  },
  {
    groupKey: "general",
    questionVi: "Tôi không rành công nghệ, có dùng được không?",
    questionEn: "I'm not technical. Can I still use this?",
    answerVi:
      "Được. Bước cuối của quy trình là hướng dẫn 1-1 cho bạn và nhân viên, kèm video quay lại từng thao tác. Bạn hỏi lại bao nhiêu lần cũng được.",
    answerEn:
      "Yes. The last step of every project is 1-on-1 training for you and your staff, with recorded videos of each task. Ask again as many times as you need.",
  },
  {
    groupKey: "general",
    questionVi: "Bao lâu thì xong?",
    questionEn: "How long does it take?",
    answerVi:
      "Mỗi dịch vụ có thời gian dự kiến ghi ở trang chi tiết, ví dụ website 7–21 ngày tuỳ gói, web app 4–8 tuần. Thời gian chốt ghi trong báo giá sau khảo sát.",
    answerEn:
      "Each service page lists a typical timeline, for example 7–21 days for a website depending on the package, 4–8 weeks for a web app. The committed timeline is in the quote after the survey.",
  },
  {
    groupKey: "general",
    questionVi: "Bảo hành 12 tháng gồm những gì?",
    questionEn: "What does the 12-month warranty cover?",
    answerVi:
      "VINTA sửa miễn phí mọi lỗi phát sinh từ mã nguồn VINTA viết trong 12 tháng kể từ ngày bàn giao. Tính năng mới hoặc thay đổi yêu cầu được báo giá riêng.",
    answerEn:
      "VINTA fixes, free of charge, any defect in code VINTA wrote for 12 months from handover. New features or changed requirements are quoted separately.",
  },
  {
    groupKey: "technical",
    questionVi: "Ai sở hữu website, tên miền và dữ liệu?",
    questionEn: "Who owns the website, the domain and the data?",
    answerVi:
      "Bạn. Tên miền đăng ký đứng tên bạn, mã nguồn và dữ liệu được bàn giao đầy đủ khi dự án hoàn thành.",
    answerEn: "You do. Domains are registered in your name, and the source code and data are handed over in full when the project is done.",
  },
  {
    groupKey: "technical",
    questionVi: "Chatbot có trả lời sai cho khách không?",
    questionEn: "Can the chatbot give customers wrong answers?",
    answerVi:
      "Chatbot chỉ trả lời dựa trên dữ liệu bạn cung cấp (bảng giá, chính sách). Câu hỏi nằm ngoài dữ liệu đó, chatbot chuyển cho nhân viên thay vì tự đoán. VINTA chạy thử với câu hỏi thật của shop trước khi bàn giao.",
    answerEn:
      "The chatbot only answers from the data you provide (price list, policies). For anything outside it, the chatbot hands over to staff instead of guessing. VINTA tests with your shop's real questions before handover.",
  },
  {
    groupKey: "technical",
    questionVi: "Hết bảo hành thì sao?",
    questionEn: "What happens after the warranty?",
    answerVi:
      "Website vẫn chạy bình thường. Bạn tự gia hạn tên miền, hosting/VPS, hoặc đăng ký gói bảo trì năm để VINTA tiếp tục cập nhật và sao lưu.",
    answerEn:
      "Your site keeps running. Renew the domain and hosting/VPS yourself, or take the annual maintenance plan so VINTA keeps updating and backing it up.",
  },
];

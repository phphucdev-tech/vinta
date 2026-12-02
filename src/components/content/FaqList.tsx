import { pick } from "@/lib/localize";
import type { Faq } from "@/server/db/schema";
import { Markdown } from "./Markdown";

interface FaqListProps {
  faqs: Faq[];
  locale: string;
}

export function FaqList({ faqs, locale }: FaqListProps) {
  return (
    <div className="faq-list">
      {faqs.map((faq) => (
        <details key={faq.id} className="faq-item">
          <summary>{pick(locale, faq.questionVi, faq.questionEn)}</summary>
          <Markdown source={pick(locale, faq.answerVi, faq.answerEn)} />
        </details>
      ))}
    </div>
  );
}

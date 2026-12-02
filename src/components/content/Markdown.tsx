import { renderMarkdown } from "@/server/markdown";

interface MarkdownProps {
  source: string;
  className?: string;
}

/** Safe by construction: renderMarkdown runs markdown-it with html:false, so stored text cannot inject tags. */
export function Markdown({ source, className = "prose" }: MarkdownProps) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }} />;
}

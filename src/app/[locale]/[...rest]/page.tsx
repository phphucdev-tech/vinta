import { notFound } from "next/navigation";

/** Unknown public paths fall through to [locale]/not-found.tsx inside the site chrome. */
export default function CatchAllPage(): never {
  notFound();
}

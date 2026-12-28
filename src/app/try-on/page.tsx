import type { Metadata, Viewport } from "next";
import { TryOn } from "@/components/try-on/TryOn";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: `${site.tryOnPage.title} — ${site.name}`,
  description: site.tryon.text,
};

export const viewport: Viewport = {
  themeColor: "#e2dbcf",
};

export default function TryOnPage() {
  return <TryOn />;
}

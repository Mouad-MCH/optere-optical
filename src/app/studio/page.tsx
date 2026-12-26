import type { Metadata } from "next";
import { StudioLoader } from "@/components/studio/StudioLoader";

// Internal page for checking the 3D glasses and rendering the hero images. Not linked from the site.
export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return <StudioLoader />;
}

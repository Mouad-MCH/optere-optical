// All site text lives here, so French and Arabic can be added later.
import type { FrameId } from "@/components/glasses/frames";

export const site = {
  name: "OPTÈRE",
  tagline: "Opticians in Rabat",
  description:
    "OPTÈRE is an optical shop in Agdal, Rabat. Book an eye test, try frames on with your camera, and pick up glasses made in our lab.",
  shop: {
    address: "18 Avenue Fal Ould Oumeir, Agdal, Rabat",
    hours: "Mon–Sat 10:00–20:00",
    whatsapp: "+212 6XX XXX XXX",
  },
  nav: [
    { label: "Shop", href: "#frames" },
    { label: "Eye test", href: "#book" },
    { label: "The Lab", href: "#lab" },
    { label: "Visit us", href: "#visit" },
  ],
  hero: {
    title: "Frames for however you see the world",
    bookEyeTest: "Book eye test",
    cta: "Book a fitting",
    prev: "Previous frame",
    next: "Next frame",
  },
  /** placeholder prices, in Moroccan dirham */
  frames: {
    atlas: { price: "1 290 MAD" },
    midnight: { price: "1 690 MAD" },
    agdal: { price: "1 490 MAD" },
  } satisfies Record<FrameId, { price: string }>,
  loader: {
    label: "Loading OPTÈRE",
  },
} as const;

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
  /**
   * Section headings: `accent` is set in the italic serif. Photos in /placeholder are free
   * Pexels stand-ins until the AI images of step 6 (docs/PROMPTS.md).
   */
  grid: {
    kicker: "The frames",
    title: { before: "Six frames, ", accent: "fitted", after: " in Agdal" },
    intro: "Three you can take apart above, three more waiting in the shop.",
    show: "Show it above",
    inStore: "In store",
    tryInStore: "Try it in the shop",
    cards: [
      { id: "atlas", name: "Atlas", shape: "Round, thin metal", photo: "/placeholder/grid-atlas.webp", alt: "A bearded man wearing thin round metal glasses" },
      { id: "midnight", name: "Midnight", shape: "Metal sunglasses", photo: "/placeholder/grid-midnight.webp", alt: "A smiling woman wearing metal sunglasses" },
      { id: "agdal", name: "Agdal", shape: "Browline", photo: "/placeholder/grid-agdal.webp", alt: "A man in a dark jacket wearing glasses, looking aside" },
      {
        id: "aviator",
        name: "Aviator",
        shape: "Thin metal, teardrop",
        price: "1 490 MAD",
        colours: [{ name: "Gold", swatch: "#d6b46a" }, { name: "Silver", swatch: "#c8ccd2" }],
        photo: "/placeholder/grid-aviator.webp",
        alt: "An older woman smiling in thin metal glasses",
      },
      {
        id: "square",
        name: "Square",
        shape: "Bold acetate",
        price: "1 190 MAD",
        colours: [{ name: "Black", swatch: "#161616" }, { name: "Tortoise", swatch: "#6b3a1a" }],
        photo: "/placeholder/grid-square.webp",
        alt: "A smiling woman in a headscarf wearing bold square glasses",
      },
      {
        id: "clear",
        name: "Clear Round",
        shape: "Crystal acetate",
        price: "1 090 MAD",
        colours: [{ name: "Crystal", swatch: "#e9eef0" }, { name: "Smoke", swatch: "#6c6f73" }],
        photo: "/placeholder/grid-clear.webp",
        alt: "A young man wearing clear round glasses",
      },
    ],
  },
  tryon: {
    kicker: "Virtual try-on",
    title: { before: "See them on ", accent: "your face", after: "" },
    text: "Open your camera and every frame sits on your face, live. Switch colours, take a photo, keep it.",
    privacy: "It all runs on your phone. No photo ever leaves it.",
    cta: "Coming soon",
    /**
     * Where the glasses land on the photo, in % of the photo: the midpoint between the
     * pupils, the frame's width, and the head's tilt in degrees. Update when the photo changes.
     */
    face: { photo: "/placeholder/tryon-face.webp", alt: "A smiling woman looking into her phone camera", x: 50.8, y: 42.6, width: 40, tilt: -3 },
  },
  lab: {
    kicker: "The Lab",
    title: "Built to come apart",
    intro: "Every part is made to be adjusted, repaired or replaced, in our lab in Agdal.",
    hint: "Scroll to take it apart · drag to turn it",
    cta: "See all frames",
    /**
     * One label per part, in the order they appear. `part` must match a part name in
     * src/components/glasses/models/*.ts. Notes: 8 words at most.
     */
    parts: {
      atlas: [
        { part: "Frame", title: "Titanium rims", note: "Thin round wire, light as a feather" },
        { part: "Lenses", title: "Lenses", note: "Anti-glare, cut to your prescription in Agdal" },
        { part: "Hinges", title: "Pinned hinges", note: "Steel pins that never wobble loose" },
        { part: "Nose pads", title: "Nose pads", note: "Soft silicone on adjustable wire arms" },
        { part: "Arms", title: "Arms", note: "Rounded tips that rest behind the ear" },
      ],
      midnight: [
        { part: "Frame", title: "Steel frame", note: "Stainless steel with a gentle face curve" },
        { part: "Lenses", title: "Lenses", note: "Polarised, with full UV400 protection" },
        { part: "Side shields", title: "Side shields", note: "Louvres that block glare from the side" },
        { part: "Spring hinge", title: "Spring hinge", note: "Flexes outward, never pinches your temples" },
        { part: "Screws", title: "Knurled screws", note: "Tightened by hand, they never work loose" },
        { part: "Arms", title: "Twin-rail arms", note: "Two rails: light, stiff and easy to adjust" },
        { part: "Tips", title: "Tips", note: "Soft rubber that grips without pressing" },
      ],
      agdal: [
        { part: "Brows", title: "Acetate brows", note: "Hand-polished, each pattern one of a kind" },
        { part: "Rivets", title: "Rivets", note: "Gold pins holding the brow to the rim" },
        { part: "Rims + bridge", title: "Rims and bridge", note: "Thin metal that holds the lenses" },
        { part: "Lenses", title: "Lenses", note: "Thin, anti-glare, cut to your prescription" },
        { part: "Nose pads", title: "Nose pads", note: "Adjusted so the frame sits level" },
        { part: "Arms", title: "Arms", note: "Acetate with a metal hinge plate" },
        { part: "Screws", title: "Screws", note: "Knurled steel, easy to tighten and repair" },
      ],
    } satisfies Record<FrameId, { part: string; title: string; note: string }[]>,
  },
} as const;

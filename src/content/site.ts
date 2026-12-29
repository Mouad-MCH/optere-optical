// All site text lives here, so French and Arabic can be added later.
import type { FrameId } from "@/components/glasses/frames";
import { pic } from "@/lib/media";

export const site = {
  name: "OPTÈRE",
  tagline: "Opticians in Rabat",
  description:
    "OPTÈRE is an optical shop in Agdal, Rabat. Book an eye test, try frames on with your camera, and pick up glasses made in our lab.",
  shop: {
    address: "18 Avenue Fal Ould Oumeir, Agdal, Rabat",
    hours: "Mon–Sat 10:00–20:00",
    whatsapp: "+212 6XX XXX XXX",
    /** placeholder number until the real one is known */
    whatsappLink: "https://wa.me/212600000000",
    mapsLink: "https://www.google.com/maps/search/?api=1&query=Avenue+Fal+Ould+Oumeir+Agdal+Rabat",
    /** opening times for the booking form: Monday–Saturday, last slot 19:30 */
    open: { from: 10, to: 20, closedDay: 0 },
  },
  nav: [
    { label: "Shop", href: "#frames" },
    { label: "Try on", href: "/try-on" },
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
   * Section headings: `accent` is set in the italic serif.
   * Photos are pic(name, placeholder): the AI file from `npm run media` once it is made
   * (docs/PROMPTS.md), until then the free Pexels stand-in in /placeholder.
   */
  grid: {
    kicker: "The frames",
    title: { before: "Six frames, ", accent: "fitted", after: " in Agdal" },
    intro: "Three you can take apart above, three more waiting in the shop.",
    show: "Show it above",
    inStore: "In store",
    tryInStore: "Try it in the shop",
    cards: [
      { id: "atlas", name: "Atlas", shape: "Round, thin metal", photo: pic("grid-atlas", "/placeholder/grid-atlas.webp"), alt: "A bearded man wearing thin round metal glasses" },
      { id: "midnight", name: "Midnight", shape: "Metal sunglasses", photo: pic("grid-midnight", "/placeholder/grid-midnight.webp"), alt: "A smiling woman wearing metal sunglasses" },
      { id: "agdal", name: "Agdal", shape: "Browline", photo: pic("grid-agdal", "/placeholder/grid-agdal.webp"), alt: "A man in a dark jacket wearing glasses, looking aside" },
      {
        id: "aviator",
        name: "Aviator",
        shape: "Thin metal, teardrop",
        price: "1 490 MAD",
        colours: [{ name: "Gold", swatch: "#d6b46a" }, { name: "Silver", swatch: "#c8ccd2" }],
        photo: pic("grid-aviator", "/placeholder/grid-aviator.webp"),
        alt: "An older woman smiling in thin metal glasses",
      },
      {
        id: "square",
        name: "Square",
        shape: "Bold acetate",
        price: "1 190 MAD",
        colours: [{ name: "Black", swatch: "#161616" }, { name: "Tortoise", swatch: "#6b3a1a" }],
        photo: pic("grid-square", "/placeholder/grid-square.webp"),
        alt: "A smiling woman in a headscarf wearing bold square glasses",
      },
      {
        id: "clear",
        name: "Clear Round",
        shape: "Crystal acetate",
        price: "1 090 MAD",
        colours: [{ name: "Crystal", swatch: "#e9eef0" }, { name: "Smoke", swatch: "#6c6f73" }],
        photo: pic("grid-clear", "/placeholder/grid-clear.webp"),
        alt: "A young man wearing clear round glasses",
      },
    ],
  },
  tryon: {
    kicker: "Virtual try-on",
    title: { before: "See them on ", accent: "your face", after: "" },
    text: "Open your camera and every frame sits on your face, live. Switch colours, take a photo, keep it.",
    privacy: "It all runs on your phone. No photo ever leaves it.",
    cta: "Try them on",
    /**
     * Where the glasses land on the photo, in % of the photo: the midpoint between the
     * pupils, the frame's width, and the head's tilt in degrees. Update when the photo changes.
     */
    face: { photo: pic("tryon-face", "/placeholder/tryon-face.webp"), alt: "A smiling woman looking into her phone camera", x: 50.8, y: 42.6, width: 40, tilt: -3 },
  },
  /** the /try-on page */
  tryOnPage: {
    title: "Virtual try-on",
    heading: { before: "Try every frame ", accent: "on", after: "" },
    intro: "Open your camera and the frames sit on your face, live. Turn your head, switch frames and colours.",
    privacy: "It all runs on your phone. No photo ever leaves it.",
    openCamera: "Open camera",
    upload: "Upload a photo",
    otherPhoto: "Choose another photo",
    back: "OPTÈRE",
    book: "Book a fitting",
    /** under the picker, once the glasses are on */
    like: "Like it?",
    /** the booking form opens with this choice picked: /?what=fitting#book */
    bookLink: "/?what=fitting#book",
    frameLabel: "Frame",
    colourLabel: "Colour",
    sizeLabel: "Size",
    status: {
      camera: "Opening the camera…",
      tracker: "Getting the face tracking ready…",
      noFace: "Look straight at the camera",
      photo: "Finding your face…",
    },
    noFacePhoto: "We couldn't find a face. Try a photo where you look straight at the camera.",
    errors: {
      denied: "The camera is blocked. Allow it for this site in your browser settings, then try again, or upload a photo.",
      missing: "We couldn't find a camera on this device. You can upload a photo instead.",
      busy: "Another app is using the camera. Close it, then try again.",
      failed: "The try-on couldn't start on this device.",
      slow: "This phone is a little slow for the live try-on. Upload a photo instead, or come and try them in the shop.",
      no3d: "This browser can't show the 3D glasses. Come and try them in the shop.",
      badPhoto: "We couldn't open that photo. Try a JPG or PNG.",
    },
    retry: "Try again",
    photo: {
      take: "Take photo",
      download: "Download",
      share: "Share",
      again: "Back to the try-on",
      /** file name: optere-atlas-silver.png */
      file: "optere",
      alt: "Your photo with the glasses on",
    },
  },
  steps: {
    kicker: "How it works",
    title: { before: "From eye test to ", accent: "ready", after: " in 48 hours" },
    list: [
      { title: "Eye test", text: "Twenty calm minutes with our optometrist, free with any frame.", photo: pic("step-1-eyetest", "/placeholder/steps/step-1.webp"), alt: "An optometrist fitting a trial frame on a woman" },
      { title: "Pick frame + lenses", text: "Try every frame on, then choose lenses that suit your day.", photo: pic("step-2-frame", "/placeholder/steps/step-2.webp"), alt: "Hands choosing glasses from a wall of frames" },
      { title: "Made in our lab", text: "Lenses cut, fitted and checked by hand, right here in Agdal.", photo: pic("step-3-lab", "/placeholder/steps/step-3.webp"), alt: "Hands fixing a pair of glasses with fine tools" },
      { title: "Ready in 48 h", text: "Pick them up and we adjust them to your face, free for life.", photo: pic("step-4-ships", "/placeholder/steps/step-4.webp"), alt: "A pair of glasses resting on an open book" },
    ],
  },
  reels: {
    kicker: "Worn in Rabat",
    title: { before: "Frames for ", accent: "every day", after: "" },
    prev: "Previous clip",
    next: "Next clip",
    wearing: "Wearing",
    /** videos live in /media/reels (not in git); posters come from reelPoster() in lib/media */
    list: [
      { id: "reel-1", frame: "atlas", colour: "black", alt: "A woman in round glasses looks into the camera" },
      { id: "reel-2", frame: "agdal", colour: "black", alt: "A man adjusts his glasses" },
      { id: "reel-3", frame: "atlas", colour: "gold", alt: "A woman in round gold glasses smiles" },
      { id: "reel-4", frame: "midnight", colour: "gold", alt: "A woman lowers her sunglasses in the sun" },
      { id: "reel-5", frame: "midnight", colour: "black", alt: "A woman in sunglasses on the beach" },
    ] satisfies { id: string; frame: FrameId; colour: string; alt: string }[],
  },
  book: {
    kicker: "Book a visit",
    title: { before: "Book your ", accent: "eye test", after: "" },
    intro: "Twenty minutes with our optometrist, then all the time you need to choose.",
    photo: pic("cta-group", "/placeholder/book-group.webp"),
    photoAlt: "Five friends in glasses and sunglasses posing together",
    form: {
      name: "Your name",
      phone: "Phone",
      phoneHint: "+212 6…",
      what: "What for",
      whatOptions: ["Eye test", "Fitting", "Repair"],
      date: "Day",
      time: "Time",
      submit: "Book my visit",
      sending: "Booking…",
      /** under a field the server (or the browser) found wrong */
      errors: {
        name: "Please write your name.",
        phone: "Please check the number: 9 to 15 digits.",
        what: "Please pick what the visit is for.",
        date: "Please pick a day in the next three months.",
        closed: "We're closed on Sundays. Please pick another day.",
        past: "That time has already passed. Please pick a later one.",
        time: "Please pick a time.",
      },
      /** when the booking can't be saved, the same details go to WhatsApp */
      unavailable: "Online booking is resting right now. Send the same details on WhatsApp and we'll confirm within the hour.",
      failed: "Something went wrong on our side. Send the same details on WhatsApp and we'll confirm within the hour.",
      limited: "That's a lot of bookings in a few minutes. Wait a little, or send this one on WhatsApp.",
      sendOnWhatsapp: "Send on WhatsApp",
    },
    done: {
      title: "You're booked in",
      text: "We'll call or WhatsApp you before the day to confirm.",
      ref: "Booking",
      calendar: "Add to calendar",
      change: "Change it on WhatsApp",
      another: "Book another visit",
      /** OPTÈRE is a portfolio piece */
      concept: "OPTÈRE is a concept project: no real appointment is made.",
    },
    whatsapp: {
      title: "Rather chat?",
      text: "Message us on WhatsApp, we answer during opening hours.",
      cta: "WhatsApp us",
    },
    visit: {
      title: "Visit the shop",
      hoursLabel: "Open",
      mapLink: "Open in Google Maps",
      mapAlt: "A simple map of Agdal with the shop on Avenue Fal Ould Oumeir",
      photo: pic("shop-interior", "/placeholder/shop.webp"),
      photoAlt: "Glasses on glass shelves in the shop",
    },
  },
  footer: {
    instagram: "@optere.rabat",
    menu: "Menu",
    visit: "Visit",
    contact: "Contact",
    rights: "© 2026 OPTÈRE",
    concept: "A concept project. OPTÈRE is not a real shop.",
  },
  reviews: {
    kicker: "Reviews",
    title: { before: "What our clients ", accent: "see", after: "" },
    rating: "4.9 / 5",
    ratingNote: "from our clients",
    /** made-up reviews for this concept shop (see the footer note) */
    list: [
      { name: "Fatima Zahra B.", what: "Eye test · Atlas", stars: 5, photo: pic("review-1", "/placeholder/reviews/review-1.webp"), text: "Years of headaches with my old lenses. They found the problem in one test, and my glasses were ready two days later." },
      { name: "Salma E.", what: "Repair", stars: 5, photo: pic("review-2", "/placeholder/reviews/review-2.webp"), text: "I came in for one lost screw and left with a frame so well adjusted I forget I'm wearing it." },
      { name: "Youssef A.", what: "Midnight · Gold", stars: 4, photo: pic("review-3", "/placeholder/reviews/review-3.webp"), text: "My sunglasses survived a whole summer in Essaouira. The spring hinges are the real thing." },
      { name: "Mehdi K.", what: "Eye test · Agdal", stars: 5, photo: pic("review-4", "/placeholder/reviews/review-4.webp"), text: "Test, frame and lenses sorted in one visit. Picked them up on Thursday, perfectly straight." },
    ],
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

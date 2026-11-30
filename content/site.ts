import type { SectionTextStyle } from "@/lib/site-text-styles"
import {
  proposalRoleDefinitions,
  proposalRoleIdAliases,
} from "@/content/proposal-roles"

export type TimelineIconName =
  | "arrival"
  | "guests"
  | "rings"
  | "departure"
  | "cocktail"
  | "fireworks"
  | "dance"

export type AttireGroupId = "entourage" | "family" | "sponsors" | "guests"
// A palette color: "#9CAF88" or { name: "Sage", hex: "#9CAF88" }
export type AttireColor = string | { name: string; hex: string }

/* ============================================================================
   SOP — CREATING / UPDATING AN INVITATION
   ----------------------------------------------------------------------------
   This file is the single source of truth for the couple's content. Pages,
   metadata (link previews), robots.txt, sitemap.xml, QR codes, the table
   finder and proposal pages all read from here. Avoid hard-coding couple
   names, dates, URLs or image paths in components — add them here instead.

   NEW INVITATION (cloned from a previous couple) — work top to bottom:
     1. COUPLE          names + nicknames (nicknames drive "Groom & Bride" text)
     2. DATE & TIMES    wedding date, day, entourage/guest/ceremony/reception times
     3. VENUES          ceremony + reception name, address, Google Maps link, photos;
                        VENUE_CARDS = one combined card or two separate cards + their labels
     4. RSVP            deadline, coordinator, phone; HASHTAGS
     5. WEBSITE         SITE_URL = "" uses Vercel's production domain; set it to force one.
                        LINK_PREVIEW_IMAGE = 1200×630 JPG for Facebook/Messenger.
                        Both feed app/layout.tsx, app/robots.ts, app/sitemap.ts,
                        lib/proposal-metadata.ts and the table finder.
                        NEXT_PUBLIC_SITE_URL (env, e.g. on Vercel) overrides SITE_URL.
     6. LOOK & FEEL     DISPLAY_MODE "plain" or "photos"
     7. SHARED IMAGES   monogram, couple-name lettering, wax seal, music, COUPLE_PHOTOS
     8. googleAPI       new Apps Script / Form URLs for THIS couple's sheet —
                        never reuse the previous couple's (guests would mix).
     9. SECTIONS        love story, timeline events, ATTIRE (cards + palette), reminders,
                        FAQ, registry accounts/QRs, playlist, snap & share, socials.
    10. Search for "⚠ check" and old couple names/hashtags/QRs and replace them.

   BEFORE GOING LIVE:
     • Put every referenced file in /public (paths are case-sensitive on Vercel).
     • Run `npm run build` to catch typos.
     • Paste the live URL in https://developers.facebook.com/tools/debug/ and
       click "Scrape Again" so Facebook picks up the new title + preview image.
       (Changing the preview image? Rename the file — FB caches by URL.)
     • Test RSVP search, a test RSVP submission, messages and /table on mobile.

   CONVENTIONS:
     • Image paths start with "/" and are relative to /public.
     • "" on a decoration/image hides it; show: false hides a card/account/link.
     • Placeholders like {couple}, {name}, {deadline} are filled automatically —
       keep the braces when editing text.
     • ⚠ marks values likely left over from a previous couple.
   ============================================================================ */

/* ============================================================================
   QUICK SETUP — edit these first.
   Every section below reads from here, so one change updates the whole site
   (loader, envelope, hero, details, timeline, RSVP, FAQ, footer, …).
   ============================================================================ */

// ── The couple ──────────────────────────────────────────────────────────────
const COUPLE = {
  bride: "Karla Kaye Bastida",
  brideNickname: "Kaye",
  groom: "Engr. Felix Marturillas Jr",
  groomNickname: "Felix",
}

// ── Date & times ────────────────────────────────────────────────────────────
const WEDDING_DATE = "April 11, 2027" // e.g. "June 5, 2027"
const WEDDING_DAY = "Sunday" //
const TIMES = {
  entourageCall: "12:00 PM", // entourage assembly
  guestArrival: "1:00 PM", // arrival at the church (shown in Event Details + reminders)
  ceremony: "1:30 PM", // wedding ceremony
  reception: "5:30 PM", // arrival at the reception venue
}

// ── Venues ──────────────────────────────────────────────────────────────────

// map: a Google Maps search link — swap in the venue's own share link (maps.app.goo.gl/…) if you have it
// photos: couple photos as placeholders until venue photos are added (files in /public)
const CEREMONY_VENUE = {
  name: "Chapel of San Pedro Calungsod, SRP, Cebu City",
  address: "Chapel of San Pedro Calungsod, SRP, Cebu City",
  map: "https://maps.app.goo.gl/Cs6ASzTrMY5imd1M6",
  photos: ["/Details/ceremony.png"],
}
const RECEPTION_VENUE = {
  name: "Golden Peak Hotel Gorordo, Cebu City",
  address: "Gorordo Avenue, corner N Escario St, Cebu City, 6000 Cebu, Philippines",
  map: "https://maps.app.goo.gl/eM9AcEfj3Z8g1JW8A",
  photos: ["/Details/reception1.png", "/Details/reception2.png"],
}

// ── Venue cards (Event Details section) ─────────────────────────────────────
// layout:
//   "separate" = two cards: ceremony (CEREMONY_VENUE) + reception (RECEPTION_VENUE)
//   "combined" = ONE card for both — use when ceremony and reception share a venue.
//                Name, address, map and photos come from CEREMONY_VENUE.
// badge        = small pill on the photo (e.g. "Ceremony & Reception")
// sectionLabel = label above the venue name (e.g. "Venue")
// showDate     = show the big Month / Day / Year
// showArrival  = show "Arrival: <guest arrival time>" (otherwise "At <time>")
const VENUE_CARDS = {
  layout: "separate" as "separate" | "combined",
  // Used when layout is "combined"
  combined: {
    badge: "Ceremony & Reception",
    sectionLabel: "Venue",
    showDate: true,
    showArrival: false,
    // Time rows on the card, e.g. "Ceremony 4:30 PM | Reception 7:00 PM"
    ceremonyLabel: "Ceremony",
    receptionLabel: "Reception",
    // false = show only the ceremony time on the combined card
    showReceptionTime: false,
  },
  // Used when layout is "separate"
  ceremony: {
    show: true,
    badge: "Ceremony",
    sectionLabel: "Ceremony Venue",
    showDate: true,
    showArrival: true,
  },
  reception: {
    show: true,
    badge: "Reception",
    sectionLabel: "Reception Venue",
    showDate: false,
    showArrival: false,
  },
}

// ── RSVP & contact ──────────────────────────────────────────────────────────
const RSVP = {
  deadline: "",
  coordinator: "Karla Kaye Bastida", // {groom} / {bride} → couple nicknames
  contact: "Karla Kaye Bastida",
  phone: "+63 956 482 5255",
}
const HASHTAGS = ["#KalexToForever"] // official wedding hashtag (Snap & Share, reminders)

// ── Attire guide (Event Details → Attire Guidelines) ────────────────────────
// SHOW = which cards to display AND their order, top to bottom. Examples:
//   ["guests"]                            guests only
//   ["entourage", "guests"]               entourage + guests
//   ["sponsors", "entourage", "guests"]   complete
//   ["guests", "sponsors"]                guests first, then sponsors
//   []                                    hide the whole attire guide
// Leave out a name to hide that card. Unknown or empty entries are ignored.
// Each card: fill in only what you need — anything left "" or [] is hidden.
//   image:     illustration path in /public ("" = no image; any size/shape works)
//   palette:   colors for this card — "#9CAF88" or { name: "Sage", hex: "#9CAF88" }
//              (names show on the swatches; [] = no palette)
//   ladies / gentlemen:
//     label:     e.g. "Ninang", "Bridesmaids", "Ladies"
//     details:   the dress code text ("" hides this half of the card)
//     highlight: phrase inside details shown bold + underlined ("" for none)
// Guest dress code colors — also shown in the "Dress Code" gentle reminder

const DRESS_CODE_PALETTE: AttireColor[] = [
  { name: "Green", hex: "#5E8C4A" },
  { name: "Yellow", hex: "#F2C230" },
  { name: "Orange", hex: "#E8833A" },
];

// Attire groups shown in the Details section (components/sections/details.tsx).
//   show      → which groups appear, in order
//   dressCode → small line under the palette title, e.g. "Formal Attire"
//   note      → closing line shown above the card's palette ("" = default color guide note)
//   Each side (ladies / gentlemen) has a label, an optional intro (details, with an
//   optional highlighted phrase) and an optional list of roles with what they wear.
const ATTIRE = {
  show: ["guests", "sponsors", "entourage"] as AttireGroupId[],

  entourage: {
    title: "Entourage",
    image: "/Details/entourage.png",
    dressCode: "Classic Filipino",
    palette: [
      { name: "Fuchsia Pink", hex: "#D6337A" },
      { name: "Barong Ecru", hex: "#EFE6D2" },
      { name: "Black", hex: "#1E1E1E" },
      { name: "Grey", hex: "#8C8C8C" },
    ] as AttireColor[],
    note: "",
    ladies: {
      label: "Ladies",
      details: "",
      highlight: "",
      roles: [{ role: "Bridesmaids", attire: "Fuchsia pink" }],
    },
    gentlemen: {
      label: "Gentlemen",
      details: "",
      highlight: "",
      roles: [
        { role: "Best Man", attire: "Barong and black pants" },
        { role: "Groomsmen", attire: "Barong and grey pants" },
      ],
    },
  },

  family: {
    title: "Family",
    image: "/Details/Family.png",
    dressCode: "Formal Attire",
    palette: [] as AttireColor[],
    note: "",
    ladies: { label: "Ladies", details: "", highlight: "", roles: [] as { role: string; attire: string }[] },
    gentlemen: { label: "Gentlemen", details: "", highlight: "", roles: [] as { role: string; attire: string }[] },
  },

  sponsors: {
    title: "Principal Sponsors",
    image: "/Details/sponsors.png",
    dressCode: "Classic Filipino",
    palette: [
      { name: "Burgundy", hex: "#6A0D28" },
      { name: "Barong Ecru", hex: "#EFE6D2" },
      { name: "Dark Brown", hex: "#4A3226" },
    ] as AttireColor[],
    note: "",
    ladies: {
      label: "Ninang",
      details: "",
      highlight: "",
      roles: [{ role: "Ninang", attire: "Burgundy" }],
    },
    gentlemen: {
      label: "Ninong",
      details: "",
      highlight: "",
      roles: [{ role: "Ninong", attire: "Barong and dark brown" }],
    },
  },

  guests: {
    title: "Wedding Guests",
    image: "/Details/reviseGuestAttire.png",
    dressCode: "Summer Palette",
    palette: DRESS_CODE_PALETTE,
    note: "Ladies, choose a floor-length dress in green, yellow, or orange from our summer palette.",
    ladies: {
      label: "Ladies",
      details: "Floor-length dresses in green, yellow, or orange.",
      highlight: "green, yellow, or orange",
      roles: [] as { role: string; attire: string }[],
    },
    gentlemen: {
      label: "Gentlemen",
      details: "Polo with chinos or suit trousers.",
      highlight: "Polo with chinos or suit trousers",
      roles: [] as { role: string; attire: string }[],
    },
  },
}

// ── Website address (used for QR codes, link previews, table finder) ────────
// Leave "" to use Vercel's production domain automatically (the custom domain once one is
// added, otherwise the .vercel.app address). Set it only to force a specific address.
// NEXT_PUBLIC_SITE_URL (env) overrides both.
const SITE_URL = ""
// Image shown when the link is shared (Facebook, Messenger, Viber, WhatsApp, X, …).
// Keep it a 1200×630 JPG under ~300 KB — Messenger/WhatsApp silently drop larger images,
// which is why forwarded links can lose their preview. Made from /Details/newLinkPreview.png.
// Use a NEW filename whenever the image changes — Facebook caches images by URL.
// (Dashboard → Site content → Link preview can replace both images and the wording.)
const LINK_PREVIEW_IMAGE = "/Details/link-preview-1200x630.jpg"
// Square (600×600) for apps that show a small square thumbnail (WhatsApp, Viber)
const LINK_PREVIEW_IMAGE_SQUARE = "/Details/link-preview-square-600.jpg"

// Site address with no trailing slash — no need to edit. Order: NEXT_PUBLIC_SITE_URL → SITE_URL →
// Vercel's production domain (system env vars, set on every Vercel build) → localhost in dev.
const vercelProductionHost =
  process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || ""
export const canonicalSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  SITE_URL ||
  (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
).replace(/\/$/, "")

// ── Look & feel ─────────────────────────────────────────────────────────────
// "plain"  = no photo backgrounds anywhere (botanical cards, hides photo-only blocks)
// "photos" = photo backgrounds on the loader, envelope and closing section
const DISPLAY_MODE = "plain" as "photos" | "plain"

// ── Shared images ───────────────────────────────────────────────────────────
const BRAND = {
  monogram: "/Details/monogram.png", // monogram (loader, envelope, closing)
  coupleNameImage: "/monogram/new-mono.png", // couple-name lettering (loader, envelope)
  seal: "/Details/seal.png", // envelope wax seal
  backgroundMusic: "/background_music/Michal Leah - The Way I Love You.mp3",
}

// Couple photos reused across the site (gallery, loader, reminders, snap & share, closing)
// — every portrait in /public/mobile-background
const COUPLE_PHOTOS = Array.from(
  { length: 24 },
  (_, i) => `/mobile-background/couple (${i + 1}).webp`,
)

// Portraits for the envelope reveal + the main cover photo (soft natural light, no heavy filters)
const COUPLE_PORTRAITS = {
  groom: "", // left photo in the envelope ("" = none — plain invitation without photos)
  bride: "", // right photo in the envelope ("" = none)
  cover: "", // photo pulled out of the envelope + home hero cover photo ("" = none)
}

// Sliding photo marquee (currently off — loadingScreen.backgroundPhotos is []; set it back to MARQUEE_PHOTOS to restore).
// Phones use the portrait shots in /public/mobile-background, desktop the landscape
// shots in /public/desktop-background — update the counts when files are added/removed.
const MARQUEE_PHOTO_COUNT = 24
export const MARQUEE_PHOTOS = Array.from(
  { length: MARQUEE_PHOTO_COUNT },
  (_, i) => `/mobile-background/couple (${i + 1}).webp`,
)
const MARQUEE_PHOTO_COUNT_DESKTOP = 41
export const MARQUEE_PHOTOS_DESKTOP = Array.from(
  { length: MARQUEE_PHOTO_COUNT_DESKTOP },
  (_, i) => `/desktop-background/couple (${i + 1}).webp`,
)

// ── Decorations ─────────────────────────────────────────────────────────────
// Change a path here to swap it on every section at once.
// To change ONE section only, override it there, e.g. decos: { ...SECTION_DECOS, footerVine: "" }
const DECOR = {
  cornerTopLeft: "/deco/top-left.png",
  cornerTopRight: "/deco/top-right.png",
  cornerBottomLeft: "/deco/bottom-left.png",
  cornerBottomRight: "/deco/bottom-right.png",
  cornerOverlayTopLeft: "/deco/ivory-peach-v1/top-left-corner.png", // floral corner layered over the top vines (loader + envelope)
  cornerOverlayTopRight: "/deco/ivory-peach-v1/top-right-corner.png",
  headerOrnament:  "/deco/bottom.png", // small sprig above titles
  footerVine: "/deco/bottom.png", // long vine at section ends
  sideLeft: "/deco/ivory-peach-v1/side-left.png", // love story side sprigs
  sideRight: "/deco/ivory-peach-v1/side-right.png",
}

// The four corners as one set
const CORNER_DECOS = {
  topLeft: DECOR.cornerTopLeft,
  topRight: DECOR.cornerTopRight,
  bottomLeft: DECOR.cornerBottomLeft,
  bottomRight: DECOR.cornerBottomRight,
}

// Default decoration set used by most sections (corners + ornament + vine)
const SECTION_DECOS = {
  ...CORNER_DECOS,
  headerOrnament: DECOR.headerOrnament,
  footerVine: DECOR.footerVine,
}

// One love story chapter (content/site.ts → loveStory.chapters)
type StoryChapter = {
  date?: string // small caps line above the title ("" shows "Chapter 0X")
  title: string
  image?: string // photo beside the text ("" for none)
  video?: string // optional silent looping video shown instead of the photo (photo is its poster)
  imageAlt?: string // photo description ("" uses loveStory.photoAlt)
  paragraphs: string[] // {groom} / {bride} → nicknames
  imagePosition?: string // which part of the photo stays in frame, e.g. "center 20%" (default "center 30%")
  layout?: "image-left" | "image-right" // optional — chapters alternate sides automatically
}

// Handy derived values — no need to edit
const COUPLE_LABEL = `${COUPLE.groomNickname} & ${COUPLE.brideNickname}`

/* ============================================================================
   SECTIONS — wording and per-section options. Values above are referenced here.
   ============================================================================ */

// Principal sponsors Google Apps Script — used by the main page and /inviteone
const SPONSORS_API = "https://script.google.com/macros/s/AKfycbwe788KcaYXkSdjX1-AsBbhLc8FkU8d7xar-yiScOOFTmHr2pI36sDDj4kDVroqgJ8m/exec"

export const siteConfig = {
  siteUrl: canonicalSiteUrl,
  linkPreviewImage: LINK_PREVIEW_IMAGE,
  linkPreviewImageSquare: LINK_PREVIEW_IMAGE_SQUARE,
  couple: {
    ...COUPLE,
    monogram: BRAND.monogram,
    backgroundMusic: BRAND.backgroundMusic,
  },
  googleAPI:{
    messageForm: "https://docs.google.com/forms/d/e/1FAIpQLSdddDGJNsAf2bKrOBayXhrd0Tpe8HWA9xskqf-lizr6qngS4A/formResponse",   //done
    message: "https://script.google.com/macros/s/AKfycbxyv3JVUkCGvuE79LUkzPhYjzNEY9IIdJ71OrVL0lcFRiVyYUP1z2QW4RzDOdL8dV7H/exec",  //done
    guestList: "https://script.google.com/macros/s/AKfycbyDZ8-58LPAHFvKjeWKvysTgaC1h49mdW2rTgy_yz-LrPIs4r9wHfSf9eJJy85DuFbT/exec",  //done
    guestRequest: "https://script.google.com/macros/s/AKfycbyhE9XQCO5hu6ZRlz_xa4LtcC3knQQ03IDwinTtxMDnuEz8ig8tkSZfgzn8N8ARLqF_/exec",  //done
    entourage: "https://script.google.com/macros/s/AKfycbyGlfi9VGZvLTKqnEq8gExPj7hdmHGpf5g_FK_8zqD5ykJVgWqggCwljr7T6YKS8n5n/exec",  //done
    sponsors: SPONSORS_API,  //done
    // Principal sponsors shown on /inviteone and /invitetwo (entourage section)
    sponsorsInviteOne: SPONSORS_API, // same sheet as sponsors above
    sponsorsInviteTwo: SPONSORS_API,
    weddingDetails: "https://script.google.com/macros/s/AKfycbyUpOW3O9U3KRUylMnSkVaFcc-LwUv1mkb3d0YrkZwfU31ErCGedIvxrCan8gYllSUZ/exec",   //done
    proposalResponses: "https://script.google.com/macros/s/AKfycbxrFIvR2m2CbYyS9NE8WOkmw_fQhmCGcyAUpUgyqR75FaMuiKOK9WpGTj7RHughrTI8/exec",  //done
    // Dashboard → Site content: section order, content edits and uploaded images
    // (google-apps-script/site-content.js). Leave "" until the script is deployed.
    siteContent: "https://script.google.com/macros/s/AKfycbyQoyo7D4FCUqu_KPmDUyfXpoTreOQ15bn40aIwauZNy-qrrRvPIqNqUzr1Q3FibW4q/exec",
////google share 
    googleShare: "https://docs.google.com/spreadsheets/d/1pDrDKrfwtEbFZHfQnxyp8ALxxC59ymURp9D91jdwqAM/edit?usp=sharing", //done
    videoMessageForm:
      "https://docs.google.com/forms/d/e/1FAIpQLSfeGlEl4CMXWefdvCw6AOPHFS1ROku_rs-Gbofa2LkVJ0sLGQ/viewform", 
  },
  wedding: {
    date: WEDDING_DATE,
    time: TIMES.ceremony,
    venue: CEREMONY_VENUE.name,
    tagline: "are getting married!",
    theme: "Our wedding palette is inspired by timeless elegance and warmth.Motif Colors: Champagne Gold, Soft Beige, Warm Soft Brown",
    motif: "#BBCED5, #B9C3A8, #F3D8C5, #D1C4D4, #ECD8BA, #F4E8D8, #E1DCCF",
  },
  // Tap-to-open card shown before the loading screen (components/loader/OpeningCard.tsx):
  // a gate-fold card tied with a satin bow. On tap the bow unties, light runs through the gold,
  // glows out of the centre seam and the two doors swing open onto the loading screen.
  // To reuse it, drop new artwork in /public and point these paths at it.
  openingCard: {
    enabled: true, // false = skip the card and start straight on the loading screen
    // true = phones only (screens up to 767px wide); tablets/desktop go straight to the loading
    // screen and never download the card's images
    mobileOnly: true,
    hintText: "Tap to open",
    // Height of the ribbon's centre line on the card art (from the top) — the bow and ribbon
    // are placed on it, so adjust this if new card art puts the ribbon higher or lower
    ribbonY: "47.5%",
    images: {
      // Front of the card, split down the middle into the two doors (portrait, ~9:16)
      card: "/loading-deco/card.webp",
      // Bow with its tails and short band ends, transparent background (1322×1190 — knot at
      // 50% across, 29% down; band ends are 0.22× its width tall)
      bow: "/loading-deco/full-ribbon.webp",
      // A straight piece of the same satin band, transparent margins (1402×1122) — one copy per
      // side of the card, meeting under the bow
      band: "/loading-deco/band.webp",
      // Close-up of the knot laid over the bow's own knot, so the knot can loosen on its own
      // (same 1322×1190 canvas as `bow`, lined up with it: loops + knot only; "" to hide)
      knot: "/loading-deco/knot.webp",
      // Gold light map for the tap shimmer, same size/framing as `card` — red = gold areas,
      // green = order the light reaches them, blue = sparkle points. "" = simple CSS shimmer
      // (the old map was drawn for the previous card art, so it is off for front-card.png)
      goldMap: "",
    },
  },
  // Opening "Save the Date" loading screen (components/loader/LoadingScreen.tsx).
  // Couple names, wedding date and ceremony details come from couple / wedding / ceremony above.
  loadingScreen: {
    // "photos" = sliding photo background + photo date cards
    // "plain"  = no images at all: soft solid background + plain date cards
    display: DISPLAY_MODE,
    // Loading screen only — overrides `display` for the loader:
    //   "photos" = photo strip + photo date cards
    //   "plain"  = invitation card wording over a soft background
    //   "poster" = couple cut-out in the middle, "Save the Date" on top, details below (see `poster`)
    loaderDisplay: "plain" as "photos" | "plain" | "poster",
    // Poster layout (loaderDisplay: "poster") — names, date, time and venue come from
    // couple / wedding / ceremony; corners from `cornerDecos` below; headline from `headline`
    poster: {
      // Couple photo with a transparent background, shown in the middle (PNG/WebP; "" to hide)
      coupleImage: "/Details/new-couple.png",
      kicker: "Together with their families", // small line above "Save the Date" ("" to hide)
      // Short lines either side of the couple, one entry per line ([] to hide a side)
      sideLeft: ["Two hearts", "One love", "Forever"],
      sideRight: ["Come", "witness", "our first", "chapter"],
      weddingOf: "The wedding of", // line above the couple's names ("" to hide)
      showVenue: true, // ceremony venue name + address under the date and time
      showProgress: true, // progress bar under the status line
      showPercent: true, // "0% … 100%" under the progress bar
      // How much the background photos are washed out (0 = full photos, 1 = hidden)
      photoVeil: 0.35,
      // Colors — shared with the envelope screen that follows, so the look carries over
      theme: {
        goldDark: "#4d5c73", // lettering: shadow side (plain silver blue — all three the same = no gradient)
        gold: "#4d5c73", // lettering: main tone (silver blue)
        goldLight: "#4d5c73", // lettering: sheen (silver blue)
        ink: "#39485a", // small capital lines (kicker, date line, venue, status)
        inkSoft: "#485a6f", // venue address
        washTop: "#f7f4ee", // color washed over the top of the photos (warm ivory)
        washBottom: "#e8ecef", // color washed over the bottom of the photos (pale mist)
      },
      // Optional image for the envelope paper that follows the poster (portrait image; its middle
      // band is used, lined up across the flap, front and pocket), e.g. "/loadingImages/kart.webp".
      // "" = the soft pink linen paper (loader-poster.css → "Linen envelope paper")
      envelopeTexture: "",
    },
    // How much the background photos are washed out on the "plain" loader (0 = full photos)
    plainPhotoVeil: 0.3,
    // Colors used when display is "plain"
    plainTheme: {
      background: "var(--color-welcome-bg)",
      text: "var(--color-welcome-text)",
      accent: "var(--color-welcome-gold)",
    },
    // Sliding photo marquee behind the loader and envelope (both display modes); files live in /public
    // Plain invitation: no photo marquee — the loader, envelope and home hero use the silk backdrop
    backgroundPhotos: [] as string[], // MARQUEE_PHOTOS
    backgroundPhotosDesktop: [] as string[], // MARQUEE_PHOTOS_DESKTOP
    // Opening title on the loader and the envelope letter — short joining words ("of", "the") are set in script
    headline: "Save the Date", // "the" is set in the Brittany script (loader + envelope letter)
    // Word between the couple's names on the loader and the envelope letter ("and", "&", "y", …)
    namesJoiner: "and",
    // {days} is replaced with the number of days left before wedding.date
    countdownText: "{days} more days to go",
    countdownOneDayText: "1 more day to go",
    countdownTodayText: "Today is the day",
    countdownPastText: "Thank you for celebrating with us",
    coupleNameImage: BRAND.coupleNameImage,
    // Shown in the three date cards (Month / Day / Year), left to right (display: "photos")
    photos: [
      "/box/box (1).webp",
      "/box/box (2).webp",
      "/box/box (3).webp",
    ],
    dateLabels: ["Month", "Day", "Year"],
    // Plain mode invitation card — classic invitation wording around the couple's names ("" to hide a line)
    plainInvite: {
      ornament: DECOR.headerOrnament,
      lineAbove: "Together with their families",
      lineBelow: "request the honour of your presence",
    },
    showCeremonyDetails: true,
    eyebrow: "You're invited",
    message: "We can't wait to celebrate with you",
    // Rotates under the progress bar while the invitation loads
    statusMessages: [
      "Gathering our favorite moments",
      "Setting the table for you",
      "Crafting your invitation experience",
    ],
    durationMs: 10000,
    // Invitation envelope (components/loader/Hero.tsx) — shares display + photos with loader above
    hintText: "Tap the Seal to Open",
    enterButtonText: "View the Invitation",
    sealImage: BRAND.seal,
    // Revealed when the envelope opens: one portrait of each, side by side (groom left, bride right)
    portraits: {
      groom: COUPLE_PORTRAITS.groom,
      bride: COUPLE_PORTRAITS.bride,
    },
    // Bouquet tucked inside the open envelope, peeking out on both sides ("" to hide)
    envelopeFlowers: DECOR.cornerBottomLeft,
    // Main page cover photo (home hero, plain display) — one natural, candid couple photo
    coverPhoto: COUPLE_PORTRAITS.cover,
    coverPhotoAlt: COUPLE_LABEL,
    // All four corner florals (top two are drawn smaller in CSS; "" hides a corner)
    cornerDecos: { ...CORNER_DECOS },
    // Floral corners drawn on top of the top corner vines ("" hides one)
    cornerOverlays: {
      topLeft: DECOR.cornerOverlayTopLeft,
      topRight: DECOR.cornerOverlayTopRight,
    },
  },
  // Home hero (components/sections/hero.tsx) — the first section after the envelope.
  // Cover photo + background photos come from loadingScreen (coverPhoto / backgroundPhotos).
  // Order of the sections between the hero and the footer (ids from lib/site-sections.ts).
  // The dashboard's Site content tab saves its own order over this one.
  sectionOrder: [
    "welcome",
    "loveStory",
    "countdown",
    "gallery",
    "messages",
    "details",
    "weddingTimeline",
    "entourage",
    "guestList",
    "bookOfGuestsFaq",
    "registry",
    "playlist",
    "snapShare",
    "seeYouThere",
  ] as string[],
  // Sections left off the page (same ids, e.g. ["registry"]); the dashboard can hide/show them
  hiddenSections: [] as string[],
  // Parts hidden inside sections, e.g. ["details:attire"] (ids from lib/site-sections.ts → SECTION_PARTS)
  hiddenParts: [] as string[],
  // What shows when the invitation link is shared (app/layout.tsx, lib/link-preview.ts).
  // {couple}, {groom}, {bride}, {date} and {venue} are filled in automatically.
  linkPreview: {
    title: "{couple} | {date}",
    description:
      "Celebrate the union of {groom} & {bride} on {date}. Discover their story, RSVP, and find important details for the ceremony and reception.",
    image: LINK_PREVIEW_IMAGE, // 1200×630 JPG
    imageSquare: LINK_PREVIEW_IMAGE_SQUARE, // 600×600 JPG
  },
  // Font / style / size / colour per section, set in dashboard → Site content → Text style
  // (shape and font ids: lib/site-text-styles.ts)
  textStyles: {} as Record<string, SectionTextStyle>,
  // Welcome card (components/sections/welcome.tsx)
  welcome: {
    title: "Welcome",
    script: "to our love story",
    quote: "Clothe yourselves with love, for it is a perfect bond of union.",
    quoteSource: "Colossians 3:14",
    paragraphs: [
      "Dear family and friends, we are overjoyed to begin this new chapter together and grateful to God for every step that led us here. What began as a simple story has grown into a love we cherish deeply — and we cannot imagine celebrating without you.",
      "This invitation holds everything you may need for our wedding day: the schedule, venue details, and a few gentle reminders along the way. Whether near or far, your presence, prayers, and warm wishes will mean more to us than words can say.",
      "Thank you for being part of our journey. We look forward to sharing this beautiful day with the people who have shaped our lives and our hearts.",
    ],
    signOff: "With all our love,",
  },
  homeHero: {
    // Four corner florals, sized per corner like the loader and envelope ("" hides a corner)
    decos: { ...CORNER_DECOS, bottomLeft: "", bottomRight: "" },
    // Thin double border around the section, under the corner florals (false hides it)
    showFrame: true,
    // Sprig tucked under the bottom of the couple's cover photo ("" hides it)
    coverVine: DECOR.headerOrnament,
    // Background photos behind the hero. One photo fills the section; several slowly cross-fade.
    // Leave empty to keep the plain silk background.
    backgroundImages: [] as string[],
    // Ivory wash over the background photos so the wording stays readable (0 = none, 1 = solid)
    backgroundVeil: 0.55,
  },
  // Couple video (components/sections/couple-video.tsx)
  coupleVideo: {
    title: "A Glimpse of Our Love",
    script: "Our Journey Together",
    subtitle: "Watch the journey that brought our hearts together",
    closingNote: "A glimpse into the moments that made our hearts one",
    // Your own video file in /public (e.g. "/video/our-story.mp4"). When set it is
    // played directly with no YouTube at all; leave "" to use youtubeId instead.
    // (A YouTube link pasted here is detected and played through YouTube.)
    videoSrc: "",
    // YouTube video ID or full link (youtu.be/…, watch?v=…, /shorts/…, /embed/…)
    youtubeId: "poC3qotRpO4",
    // Cover image shown before the video plays
    thumbnail: "/desktop-background/couple (19).webp",
    thumbnailAlt: `${COUPLE_LABEL} — video cover`,
    playLabel: "Play our video",
  },
  // Our love story (components/sections/love-story.tsx + StorySection)
  loveStory: {
    title: "Our Love Story",
    subtitle: "a story written by God",
    // Short opening line under the title ("" hides it)
    intro:
      "From a game of chess to a “yes” before the altar in Baguio — this is the story of how Benedict and Olivia found their way to forever.",
    // Small sprig above the title ("" hides it)
    headerOrnament: DECOR.headerOrnament,
    // Shown above a chapter's title when it has no date, e.g. "Chapter 03"
    chapterLabel: "Chapter",
    // Photo description used when a chapter has no imageAlt
    photoAlt: "{groom} and {bride}",
    // Large faint chapter number (01, 02 …) behind each chapter's text
    showChapterNumbers: true,
    // Small heart divider between chapters
    showChapterDividers: true,
    // Closing block: big word, hashtag, then the verse (also shown in Snap & Share)
    closingEyebrow: "", // large word on top (was "Puhon") — "" hides it
    closingHashtag: "", // hashtag under it (was HASHTAGS[0]) — "" hides it
    closingQuoteLead: "", // bold first line ("" for none)
    closingQuote: "“He has made everything beautiful in its time.”",
    closingCitation: "Ecclesiastes 3:11",
    // Four corner florals framing the section, sized per corner like the loader ("" hides a corner)
    decos: { ...CORNER_DECOS },
    // Thin double border around the section, under the corner florals (false hides it)
    showFrame: true,
    eucalyptusDecos: {
      topLeft: DECOR.sideLeft,
      bottomRight: DECOR.sideRight,
      timelineTop: DECOR.headerOrnament,
      sectionBottom: DECOR.headerOrnament, // dusty-blue sprig under the closing verse ("" hides it)
    },
    // The story, one chapter at a time (fields: see StoryChapter above). Photos come from
    // /public/mobile-background. Add, remove or reorder chapters freely — sides alternate on their own.

chapters: [
  {
    date: "How We Met",
    title: "Crossing Paths",
    image: "/mobile-background/couple (1).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Bata pa lamang kami nang magkrus ang aming mga landas sa tulong ng larong chess.",
    ],
  },
  {
    date: "How We Met",
    title: "“Master”",
    image: "/mobile-background/couple (2).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Hinding-hindi ko malilimutan ang araw na napahanga ko siya sa aking paglalaro—ang mismong sandali na iyon ang naging dahilan upang tawagin niya akong “master”.",
    ],
  },
  {
    date: "How We Met",
    title: "A Simple Kumustahan",
    image: "/mobile-background/couple (3).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Noong una, bihira lamang kaming mag-usap sa Facebook sapagkat hindi kami ganoon kalapit sa isa't isa; isang simpleng kumustahan lamang tapos taon na naman ang aabutin bago ulit magkaroon ng kumbersasyon.",
    ],
  },
  {
    date: "How We Met",
    title: "In the Right Time",
    image: "/mobile-background/couple (4).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Wala pa man akong ganap na nauunawaan sa kahulugan ng pag-ibig sa mga panahong iyon, napatunayan kong ang tamang panahon lamang pala ang may kakayahang magpalitaw sa taong itinakda para sa iyo.",
      "— Benedict",
    ],
  },
  {
    date: "September 3, 2026 · Baguio City",
    title: "The Proposal",
    image: "/mobile-background/couple (5).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Isang mahalumigmig na umaga noong Setyembre 3, 2026 sa Lungsod ng Baguio, nagtungo kami sa Mirador Heritage and Eco-Spirituality Park—ang mismong araw na itinakda ng Maykapal upang hilingin ang kanyang kamay sa pag-iisang-dibdib.",
    ],
  },
  {
    date: "The Proposal",
    title: "A Prayer in the Chapel",
    image: "/mobile-background/couple (6).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Sa kabila ng iba't ibang emosyong nag-uunahan sa aking dibdib, buong-puso ko muna itong ipinagdasal sa loob ng kapilya. Doon ay damang-dama ko ang banal na presensya ng Diyos.",
    ],
  },
  {
    date: "The Proposal",
    title: "A Faith Rekindled",
    image: "/mobile-background/couple (7).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Nabalot ako ng kapayapaan at pagmamahal—isang tila apoy sa loob ng aking puso na muling nagpaliyab sa pananampalatayang matagal na nalamigan.",
    ],
  },
  {
    date: "The Proposal",
    title: "Before the Altar",
    image: "/mobile-background/couple (8).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Sa harap ng altar, lumuhod ako habang nakatitig sa kanyang mga mata at mahigpit na hawak ang singsing. Sa kanyang matamis na pagbigkas ng salitang “oo”, kasabay ng dahan-dahang pagpatak ng aming mga luha, naging saksi ang Langit sa pagbubukas ng isang bagong kabanata ng aming buhay.",
      "— Benedict",
    ],
  },
  {
    date: "Our Story",
    title: "Like a Novel",
    image: "/mobile-background/couple (9).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Ang kuwento ng aming pag-iibigan ay mahihahalintulad namin sa isang nobelang punong-puno ng kaganapan. Bawat kabanata ay may kuwento ngunit sa pinakahuling yugto nito ay masusumpungan pa rin namin isa’t isa at mananaig pa rin ang dalawang pusong sinubok man ng panahon sa kanilang nakaraan ngunit nahanap pa rin ang liwanag at kasagutan na matagal na nilang inaasam… ang mahanap ang tunay at wagas na pag-iibigan.",
    ],
  },
  {
    date: "Our Story",
    title: "Our Forever",
    image: "/mobile-background/couple (10).webp",
    imageAlt: "{groom} and {bride} together",
    imagePosition: "center 28%",
    paragraphs: [
      "Sa loob ng isang taon na pagmamahalan, sa wakas magaganap o mangyayari na ang aming planong pag-iisang dibdib. Malayo na ang aming narating ngunit batid naming malayo pa ang aming babagtasin tungo sa pangarap namin… ang magkaroon ng masaya at payapang pamilya. Mamahalin namin ang isa’t isa hanggang sa aming huling paghinga, ngunit batid naming mas mahal kami ng Diyos na Siyang nakapagitna at Siyang may akda sa kuwentong pagmamahalan nina Benedict at Olivia.",
    ],
  },
] as StoryChapter[],
  },
  // Gallery section (components/sections/gallery.tsx)
  gallery: {
    eyebrow: "Our Moments",
    title: "Gallery",
    subtitle: "our favorite moments",
    description:
      "From our first chapter to this beautiful season of commitment — every moment has been a testament to love, faith, and grace.",
    footnote:
      "More pictures will be added as we gather the rest of our favorite moments. Please check back — this gallery is still growing.",
    buttonText: "View Full Gallery",
    buttonHref: "/gallery",
    // Corner florals (sized per corner like the loader), sprig above the title and
    // sprig under the footnote — "" hides any of them
    decos: {
      ...CORNER_DECOS,
      headerOrnament: DECOR.headerOrnament,
      footerVine: DECOR.headerOrnament,
    },
    // Thin double border around the section and the full gallery page (false hides it)
    showFrame: true,
    // Small labels
    swipeHint: "Swipe to explore", // under the phone carousel
    lightboxSwipeHint: "Swipe to navigate", // inside the full-screen photo view
    resetZoomText: "Reset Zoom",
    // Full gallery page (/gallery)
    page: {
      backText: "Back to invitation",
      backTextShort: "Back", // narrow phones
      label: "Gallery", // top bar, beside the couple's names
      emptyText: "No images to display.",
    },
    // Uses COUPLE_PHOTOS; replace with your own list if the gallery should differ.
    // text → caption used as the photo's description
    images: COUPLE_PHOTOS.map((image, i) => ({ image, text: `${COUPLE_LABEL}, photo ${i + 1}` })),
  },

  // Event details section (components/sections/details.tsx)
  // Venue names, addresses, dates, times, maps and venue photos come from ceremony / reception below.
  // In reminder text, {guestsTime} and {ceremonyTime} are replaced from ceremony below.
  eventDetails: {
    eyebrow: "Our Celebration",
    title: "Event Details",
    subtitle: "our special day",
    description: "Everything you need to know about our special day.",
    // Verse under the description — "" hides it
    verse: "And now abideth faith, hope, charity, these three; but the greatest of these is charity.",
    verseCitation: "1 Corinthians 13:13",
    decos: { ...SECTION_DECOS },
    // Thin double border around the section (false hides it)
    showFrame: true,
    // Venue cards layout:
    //   "separate" = one card each for ceremony and reception (uses ceremony / reception below)
    //   "combined" = ONE card for both — use when ceremony and reception share a venue.
    //                Venue name, address, map and photos come from CEREMONY_VENUE;
    //                the card lists both times (ceremony.time + reception.time).
    // Set in QUICK SETUP → VENUE_CARDS
    venues: VENUE_CARDS,
    labels: {
      arrival: "Arrival",
      at: "At",
      scanForDirections: "Scan for directions",
      getDirections: "Get Directions",
      copyAddress: "Copy Address",
      copied: "Copied!",
    },
    // Cards, colors, images and which groups show → QUICK SETUP → ATTIRE
    attire: {
      title: "Attire Guidelines",
      description: "Our theme is Classic Filipino in a summer palette. We'd love for you to dress with us — please find your role below.",
      // Shown above a card's palette
      paletteTitle: "Dress Code Palette",
      paletteSubtitle: "", // script line under the palette title — "" hides it
      colorGuideTitle: "Color Guide",
      colorGuideNote: "Choose any shade from the palette below. Solid colors and soft, flowy fabrics are all welcome.",
      // Order and visibility come from ATTIRE.show (skips blanks, typos and repeats)
      groups: ATTIRE.show
        .filter((id, i, list) => ["entourage", "family", "sponsors", "guests"].includes(id) && list.indexOf(id) === i)
        .map((id) => ({ id, ...ATTIRE[id] })),
      // Shared dress code palette (used by the "Strictly Formal" reminder)
      palette: DRESS_CODE_PALETTE,
    },
    reminders: {
      title: "Gentle Reminders",
      description: "A few thoughtful notes to help everyone enjoy our celebration.",
      // Small photos that take turns above the "Gentle Reminders" title (files in /public/box)
      images: [
        "/box/box (1).png",
        "/box/box (2).png",
        "/box/box (3).png",
        "/box/box (4).png",
      ],
      // Keep this to the 3 most important notes — everything else lives in the FAQ (faq.items)
      // showPalette: shows the dress code palette after the first paragraph
      items: [
        {
          title: "Arrival",
          variant: "soft" as "accent" | "soft",
          showPalette: false,
          paragraphs: [
            "Please arrive by {guestsTime} so you can find your seat and settle in before the ceremony begins at {ceremonyTime}. Thank you for being on time.",
          ],
        },
        {
          title: "Dress Code",
          variant: "accent" as "accent" | "soft",
          showPalette: true,
          paragraphs: [
            "Gentlemen: polo with chinos or suit trousers. Ladies: floor-length dresses in green, yellow, or orange from our summer palette.",
            "Please avoid casual clothes and all-white outfits.",
          ],
        },
        {
          title: "Intimate Gathering",
          variant: "accent" as "accent" | "soft",
          showPalette: false,
          paragraphs: [
            "While your little ones are so dear to us, we have decided to celebrate our day with an intimate, adults-only gathering.",
            "We hope you will be able to share in our joy.",
          ],
        },
      ],
    },
  },
  // Wedding day timeline (components/sections/wedding-timeline.tsx)
  weddingTimeline: {
    kicker: "Join us as we tie the knot!",
    title: "Timeline",
    subtitle: "our wedding day",
    description:
      "From the first arrival to the last farewell, here is how we will spend this day together.",
    // "" hides the verse — Ecclesiastes 3:11 is already shown in the Love Story
    quote: "",
    quoteCitation: "",
    // Optional corner decorations — leave "" to hide
    decos: {
      topLeft: "",
      topRight: "",
      bottomLeft: "",
      bottomRight: "",
    },
    // Each event — shown top to bottom in this order (move a block to reorder):
    //   show:     true = display on the site, false = hide it (still kept here to edit later)
    //   time:     shown above the title; TIMES.* come from QUICK SETUP, others are typed in, e.g. "4:00 PM"
    //   location: text shown under the title; {ceremony} / {reception} are replaced
    //             with ceremony.location / reception.location ("" to hide)
    //   image:    line-art illustration from /public/weddingTimeline; "" to use the icon instead
    //   icon:     fallback icon when there is no image —
    //             "arrival" | "guests" | "rings" | "departure" | "cocktail" | "fireworks" | "dance"
    //   description: not shown on the site (kept only as a note)
    events: [
      {
        show: true,
        time: "2:00 PM",
        title: "Arrival",
        description: "Guests arrive at the church.",
        location: "{ceremony}",
        image: "/weddingTimeline/Elegant Wedding Guests Arrive Sign.png",
        icon: "guests" as TimelineIconName,
      },
      {
        show: true,
        time: "2:30 PM",
        title: "Wedding Ceremony",
        description: "We exchange our vows before God, family and friends.",
        location: "{ceremony}",
        image: "/weddingTimeline/WeddingCeremony.png",
        icon: "rings" as TimelineIconName,
      },
      {
        show: true,
        time: "4:00 PM",
        title: "Post-Nup Pictorial",
        description: "Photos with the newlyweds.",
        location: "{ceremony}",
        image: "/weddingTimeline/PhotoSession.png",
        icon: "rings" as TimelineIconName,
      },
      {
        show: true,
        time: "5:30 PM",
        title: "Arrival at the Reception",
        description: "Guests make their way to the reception venue.",
        location: "{reception}",
        image: "/weddingTimeline/arrival.png",
        icon: "arrival" as TimelineIconName,
      },
      {
        show: true,
        time: "5:30 – 6:00 PM",
        title: "Bite & Mingle",
        description: "Light bites while everyone settles in.",
        location: "{reception}",
        image: "/weddingTimeline/CockTailHour.png",
        icon: "cocktail" as TimelineIconName,
      },
      {
        show: true,
        time: "6:00 PM",
        title: "The Celebration",
        description: "The program proper begins.",
        location: "{reception}",
        image: "/weddingTimeline/reception welcom.png",
        icon: "fireworks" as TimelineIconName,
      },
      {
        show: true,
        time: "7:00 PM",
        title: "Dinner",
        description: "Dinner is served.",
        location: "{reception}",
        image: "/weddingTimeline/DinnerService.png",
        icon: "cocktail" as TimelineIconName,
      },
      {
        show: true,
        time: "8:00 PM",
        title: "Toast & Speeches",
        description: "Words of love from family and friends.",
        location: "{reception}",
        image: "/weddingTimeline/cakecutting.png",
        icon: "fireworks" as TimelineIconName,
      },
      {
        show: true,
        time: "8:30 – 9:30 PM",
        title: "Cocktail Hour",
        description: "Drinks, music and dancing.",
        location: "{reception}",
        image: "/weddingTimeline/dance.png",
        icon: "dance" as TimelineIconName,
      },
      {
        show: true,
        time: "9:30 PM",
        title: "Grand Exit",
        description: "Thank you for celebrating with us!",
        location: "{reception}",
        image: "/weddingTimeline/SendOff.png",
        icon: "departure" as TimelineIconName,
      },
    ],
  },
  // Wedding entourage (components/sections/entourage.tsx)
  // Names and roles come from the Google Sheet (googleAPI.entourage); couple names from couple above.
  entourage: {
    eyebrow: "Our People",
    title: "Wedding Entourage",
    subtitle: "standing with us",
    description: "Honoring those who stand with us on our special day",
    coupleKicker: "Together as one",
    coupleLine: "The beginning of our forever",
    coupleHeading: "The Couple",
    groomRole: "Groom",
    brideRole: "Bride",
    loadingText: "Loading entourage...",
    retryingText: "Still gathering the wedding party. Trying again...",
    errorText: "Unable to load entourage",
    retryText: "Try again",
    // Corner florals (sized per corner like the loader), sprig above the title and
    // sprig at the end of the section — "" hides any of them
    decos: {
      ...CORNER_DECOS,
      headerOrnament: DECOR.headerOrnament,
      footerVine: DECOR.headerOrnament,
    },
    // Thin double border around the section (false hides it)
    showFrame: true,
    // Rename any heading shown in the entourage card: "Heading as shown": "Your text"
    headingLabels: {
      "Parents of the Groom": "Parents of the Groom",
      "Parents of the Bride": "Parents of the Bride",
      "Principal Sponsors": "Principal Sponsors",
      "Peer Sponsors": "Peer Sponsors",
      "Family of the Groom": "Family of the Groom",
      "Family of the Bride": "Family of the Bride",
      "Man of Honor": "Man of Honor",
      "Best Man": "Best Man",
      "Maid of Honor": "Maid of Honor",
      "Matron of Honor": "Matron of Honor",
      "Little Groom": "Little Groom",
      "Little Bride": "Little Bride",
      "Flower Girls": "Flower Girls",
      "Beloved Entourage": "Beloved Entourage",
      "Candle Sponsors": "Candle Sponsors",
      "Veil Sponsors": "Veil Sponsors",
      "Cord Sponsors": "Cord Sponsors",
      "Bridesmen": "Bridesmen",
      "Escorts": "Escorts",
      "Petal Maidens": "Petal Maidens",
    } as Record<string, string>,
  },
  // RSVP / guest list (components/sections/guest-list.tsx) — card, search, RSVP form and all modals.
  // Placeholders in curly braces are filled in automatically: {name}, {count}, {n}.
  // The RSVP deadline itself comes from details.rsvp.deadline.
  rsvp: {
    headerOrnament: DECOR.headerOrnament, // "" to hide
    title: "RSVP",
    script: "Are you going",
    intro: "Kindly confirm your attendance so we may prepare a place for you at our celebration.",
    deadlineLabel: "RSVP Deadline",
    openButton: "Tap here to respond",
    search: {
      title: "RSVP",
      script: "Find your Name",
      placeholder: "Begin with your first name",
      loading: "Preparing the guest list. We'll keep trying until names appear.",
      refine: "Keep typing to refine results",
      notFoundTitle: "Not finding your name?",
      notFoundText: "We'd love to have you with us. Send a request to join the celebration.",
      requestButton: "Request to Join",
    },
    invite: {
      title: "You are Invited",
      scriptFallback: "to our celebration",
      greeting: "Hello {name}, you are invited to our wedding!",
      seats: "We've reserved {count} for you.",
      seatSingular: "seat",
      seatPlural: "seats",
    },
    responded: {
      title: "Thank You for Responding!",
      text: "We've received your RSVP and look forward to celebrating with you!",
      attending: "You're Attending!",
      declined: "Unable to Attend",
      guestCountLabel: "Number of Guests",
      closeButton: "Close",
    },
    form: {
      nameLabel: "Full Name *",
      namePlaceholder: "Enter your full name",
      optional: "(Optional)",
      emailLabel: "Email Address",
      emailPlaceholder: "your.email@example.com",
      attendLabel: "Can you attend? *",
      yes: "Yes!",
      no: "Sorry, No",
      companionsLabel: "Who's Coming With You?",
      companionsHint: "Please provide names and relationships for your {count} additional {guests}",
      guestSingular: "guest",
      guestPlural: "guests",
      companionTitle: "Guest {n}",
      companionNameLabel: "Full Name",
      companionNamePlaceholder: "Name of guest {n}",
      relationshipLabel: "Relationship with {name}",
      relationshipFallbackName: "Primary Guest",
      relationshipPlaceholder: "e.g., Spouse, Friend, Child, Parent",
      // One-tap relationship choices shown under the relationship field
      relationshipOptions: ["Spouse", "Partner", "Child", "Parent", "Sibling", "Friend"],
      companionProgress: "Guest {n} of {total}",
      companionsAdded: "{done} of {total} added",
      prevButton: "Back",
      nextButton: "Next guest",
      phoneLabel: "Phone Number",
      phonePlaceholder: "09XX XXX XXXX",
      phoneNote: "For wedding updates only. Your number stays private and will never be shown to other guests.",
      submitting: "Submitting...",
      submit: "Submit RSVP",
    },
    phoneAlert: {
      title: "A phone number is needed",
      paragraphs: [
        "We ask for your number so we can reach you with important updates — seating, timing, or anything you may need on the day.",
        "Your number will not appear on this invitation, and it will not be shared with other guests. It is kept private and used only by us and our coordinators to take care of you.",
      ],
      button: "Add my number",
    },
    // Shown when someone submits a name that has already confirmed
    alreadyConfirmed: {
      title: "You're Already Confirmed",
      eyebrow: "Welcome back",
      text: "Your RSVP is already with us — here's what we have on file.",
      statusLabel: "Response",
      statusValue: "Attending",
      seatsLabel: "Seats reserved",
      companionsLabel: "Coming with you",
      confirmedOnLabel: "Confirmed on",
      question: "Plans changed? Let us know below — no worries at all.",
      keepButton: "Keep my RSVP",
      cancelButton: "I can no longer attend",
      cancelling: "Updating...",
    },
    success: {
      title: "RSVP Confirmed",
      declinedTitle: "Response Received",
      attending: "We're thrilled you'll be joining us — your spot is saved!",
      declined: "We'll miss you, but thank you for letting us know.",
      neutral: "Thank you for your response!",
      messagePrompt:
        "Before you go, leave a message for the couple — your words will be a cherished memory they can always look back on.",
      messageButton: "Leave a Message",
      laterButton: "Maybe later — close",
    },
    request: {
      title: "Request",
      script: "to join us",
      greetingNamed: "Hi {name} — want to celebrate with us? Send a request!",
      greeting: "Want to celebrate with us? Send a request!",
      optional: "(Optional)",
      nameLabel: "Full Name *",
      namePlaceholder: "Enter your full name",
      emailLabel: "Email Address",
      emailPlaceholder: "your.email@example.com",
      phoneLabel: "Phone Number",
      phonePlaceholder: "+63 912 345 6789",
      guestsLabel: "Number of Guests *",
      guestsPlaceholder: "How many guests?",
      messageLabel: "Message",
      messagePlaceholder: "Share why you'd like to join...",
      submitting: "Submitting...",
      submit: "Send Request",
      sentTitle: "Request Sent!",
      sentText: "We've received your request",
      sentSubtext: "We'll review it and get back to you soon",
      autoClose: "This will close automatically",
    },
    messages: {
      thankYou: "Thank you for your response!",
      requestSubmitted: "Request submitted! We'll review and get back to you.",
      loadFailed: "Failed to load guest list",
      selectAttendance: "Please select if you can attend",
      nameRequired: "Please enter your full name",
      invalidEmail: "Please enter a valid email address",
      requestFailed: "Failed to submit request. Please try again.",
      submitFailed: "We couldn't save your RSVP. Please check your connection and try again.",
    },
  },
  // Messages wall (components/sections/message-wall-display.tsx)
  // Small decorations on each message card — leave "" to hide
  // Wording for the Messages section — "{couple}" is replaced by the couple's names
  messageWall: {
    title: "Love Notes",
    script: "and prayers",
    intro: "Share a short note, wish, or prayer for {couple}. Every message becomes part of our story.",
    formTitle: "Share Your Love",
    formSubtitle: "Leave a note for {couple} to read and keep.",
    nameLabel: "Your Name",
    namePlaceholder: "Full name",
    messageLabel: "Your Message",
    messagePlaceholder: "Write your wishes, prayer, or kind words for {couple}...",
    sendButton: "Send Message",
    sendingText: "Sending...",
    sentText: "Sent!",
    successTitle: "Message sent",
    successText: "Thank you for your kind words.",
    errorTitle: "Unable to send message",
    errorText: "Please try again in a moment.",
    wallTitle: "Messages from Loved Ones",
    wallSubtitle: "Warm words from family and friends",
    readMore: "Read full message",
    emptyTitle: "No messages yet",
    emptyText: "Be the first to leave a note for the happy couple.",
    emptyBadge: "Your message will appear here",
    cardDecos: {
      topRight: DECOR.cornerTopRight, // sprig tucked in the card's top-right corner
      bottomLeft: "", // e.g. DECOR.cornerBottomLeft (sits behind the text — keep it subtle)
    },
  },
  // Book of guests (components/sections/book-of-guests.tsx) — confirmed guests come from the guest list API.
  bookOfGuests: {
    title: "Book of Guests",
    subtitle: "celebrating with us",
    description:
      "Meet the cherished souls joining us in celebration — your presence makes our day truly special.",
    statsEyebrow: "Our Celebration",
    guestSingular: "Guest",
    guestPlural: "Guests",
    statsCaption: "Celebrating With Us",
    rsvpSingular: "RSVP",
    rsvpPlural: "RSVPs",
    partySingular: "Party",
    partyPlural: "Parties",
    thankYou: "Thank you for confirming your RSVP — your presence means the world to us.",
    updatedLabel: "Updated",
    refreshLabel: "Refresh guest counts",
    listEyebrow: "Joining Us",
    listDescription: "A glimpse of the wonderful guests celebrating with us",
    vipLabel: "VIP",
    noTable: "No Table Yet",
    tableLabel: "Table {table}",
    partyLabel: "In party",
    companionsLabel: "Coming with",
    prevLabel: "Previous guests",
    nextLabel: "Next guests",
    pageLabel: "Show page {n}",
    // Shown when a guest has more than 4 companions
    companionsMore: "+{count} more",
    companionsLess: "Show less",
    confirmedLabel: "Confirmed",
    emptyTitle: "Guest list updating",
    emptyText: "Confirmed guests will appear here as RSVPs come in.",
    // How many guest cards show per page (pages turn every few seconds — paused while
    // someone is reading or after they use the arrows; swipe works on phones)
    cardsPerView: 4,
    // Corner florals (sized per corner like the loader), sprig above the title and
    // sprig at the end of the section — "" hides any of them.
    // On the invitation page Book of Guests shows the top corners and FAQ the bottom ones.
    decos: {
      ...CORNER_DECOS,
      headerOrnament: DECOR.headerOrnament,
      footerVine: DECOR.headerOrnament,
    },
    // Thin double border around the section (false hides it)
    showFrame: true,
  },
  // FAQ (components/sections/faq.tsx)
  // In answers you can use:
  //   {deadline}    → details.rsvp.deadline
  //   {coordinator} → details.rsvp.coordinator
  //   {contact}     → " at <phone>" when details.rsvp.phone is set (empty while "to be announced")
  //   [link text](#section-id) → a link that smoothly scrolls to that section
  //   A blank line (\n\n) starts a new paragraph; lines starting with "• " show as a bulleted list
  faq: {
    eyebrow: "A Few Notes",
    title: "Frequently Asked Questions",
    subtitle: "everything you need to know",
    description:
      "Helpful notes so you can simply arrive, celebrate, and enjoy this new chapter with us.",
    // Corner florals (sized per corner like the loader), sprig above the title and
    // sprig at the end of the section — "" hides any of them.
    // On the invitation page Book of Guests shows the top corners and FAQ the bottom ones.
    decos: {
      ...CORNER_DECOS,
      headerOrnament: DECOR.headerOrnament,
      footerVine: DECOR.headerOrnament,
    },
    // Thin double border around the section (false hides it)
    showFrame: true,
    // Answers: blank line = new paragraph, "• " = bullet, [label](#section) or [label](https://…) = link.
    // {deadline} {coordinator} {contact} {groom} {bride} are filled in automatically.
    items: [
      {
        question: "When and where is the wedding?",
        answer: `Our wedding will be on ${WEDDING_DAY}, ${WEDDING_DATE}. The ceremony begins at ${TIMES.ceremony}, followed by the reception at ${TIMES.reception}, with an early dinner, laughter and dancing.\n\n• Ceremony: ${CEREMONY_VENUE.name}, ${CEREMONY_VENUE.address}. [Open in Google Maps](${CEREMONY_VENUE.map})\n• Reception: ${RECEPTION_VENUE.name}, ${RECEPTION_VENUE.address}. [Open in Google Maps](${RECEPTION_VENUE.map})`,
      },
      {
        question: "What time should I arrive?",
        answer: `Please arrive by ${TIMES.guestArrival} so you have time to park, find your seat and settle in. The ceremony will begin promptly at ${TIMES.ceremony}.\n\nEntourage members are kindly requested to be at the venue by ${TIMES.entourageCall}.`,
      },
      {
        question: "How do I RSVP?",
        answer:
          "Please RSVP through the [guest list](#guest-list) on this invitation: search for your name and confirm your attendance.\n\nKindly respond by {deadline}.\n\nFor questions, please reach out to {coordinator}{contact}.",
      },
      {
        question: 'Do we still need to RSVP if we already said "Yes" to the couple?',
        answer:
          "Yes, please. Your formal RSVP helps us finalize the headcount for catering and seating, so every guest has a place prepared for them.",
      },
      {
        question: "What if I RSVP'd but can no longer attend?",
        answer:
          "We will miss you, and we understand that some things are beyond our control. Please let us know as soon as possible so we can reallocate your seat/s.",
      },
      {
        question: 'I said "No" but my plans changed. Can I still come?',
        answer:
          "Please message us first, as our guest list is limited. If a seat becomes available, we will let you know as soon as we can. Kindly do not attend unannounced, as we may not have a seat prepared for you.",
      },
      {
        question: 'Can I bring a "Plus One"?',
        answer:
          "As much as we would love to celebrate with everyone, our venue and guest list are limited. Our wedding is strictly by invitation, and only the names reserved for you on the guest list can be accommodated.",
      },
      {
        question: "Are children invited?",
        answer:
          "While your little ones are so dear to us, we have decided to celebrate our day with an intimate, adults-only gathering.\n\nWe hope you will be able to share in our joy.",
      },
      {
        question: "What should I wear?",
        answer:
          "Please follow the [attire guide](#details) in Event Details.\n\n• Guests: gentlemen in a polo with chinos or suit trousers; ladies in a floor-length dress in green, yellow, or orange.\n• Principal sponsors: Ninang in burgundy; Ninong in a barong with dark brown.\n• Entourage: bridesmaids in fuchsia pink; best man in a barong with black pants; groomsmen in a barong with grey pants.",
      },
      {
        question: "May we choose our own seats at the reception?",
        answer:
          "We kindly ask that you take the seat reserved for you. Each table has been arranged with care so you can share the evening with the people we hoped you would sit with.",
      },
      {
        question: "Is there parking at the venue?",
        answer:
          "Yes, parking for cars and motorcycles is available inside the venue. Arriving a little early will give you time to park comfortably.",
      },
      {
        question: "Will the ceremony be unplugged?",
        answer:
          "Mostly. You may take a few photos, but please keep it minimal and avoid blocking or crowding our official photographers. We would love for everyone to stay present with us in the moment — professional photos will be shared after the wedding.",
      },
      {
        question: "Can I take photos and videos during the reception?",
        answer:
          `Absolutely! Capture all the joy you can. We would love to see your snaps, so please upload them through [Snap and Share](#snap-share) and use our official hashtag, ${HASHTAGS[0]}.`,
      },
      {
        question: "What if I have dietary restrictions or allergies?",
        answer:
          "Please let us know about any dietary restrictions or allergies when you RSVP so we can make sure you enjoy the celebration comfortably.",
      },
      {
        question: "What gift should we give?",
        answer:
          "Your presence and prayers are the greatest gifts of all. Should you wish to bless us further, a monetary gift is one we highly suggest. Please see our [gift guide](#registry).",
      },
      {
        question: "Can I share the invitation online?",
        answer:
          "Please keep this one just between us! Kindly refrain from posting our invitation on social media.",
      },
      {
        question: "May I make an announcement or a proposal during the wedding?",
        answer:
          "To keep the day centered on our celebration, we kindly ask that there be no surprise announcements or proposals during our wedding.",
      },
      {
        question: "When is the best time to take our leave?",
        answer:
          "It would mean so much if you could stay with us until the end of the program. We have prepared the evening with love, and we hope you will laugh, take photos and celebrate with us until the very last dance.",
      },
      {
        question: "How can I help make the day special?",
        answer:
          "• Pray with us for good weather and the Lord's continued blessings as we begin this new chapter as husband and wife.\n• RSVP as soon as your schedule is cleared.\n• Dress according to the attire guide and color palette.\n• Arrive on time.\n• Follow the seating arrangement at the reception.\n• Stay until the end of the program.\n• Join the activities and enjoy!",
      },
    ],
  },
  // Gift guide (components/sections/registry.tsx). The signature uses couple.groomNickname / brideNickname.
  registry: {
    eyebrow: "A Token of Love",
    title: "Gift Guide",
    subtitle: "with gratitude",
    description: "Having you celebrate with us is the greatest gift of all.",
    paragraphs: [
      // One line per verse line (registry.tsx keeps the line breaks)
      "With all that we have, we've been truly blessed.\nYour presence and prayers are all that we request.\nBut if you desire to give nonetheless,\nA monetary gift is one we highly suggest.",
      "Should you wish to bless us as we begin our life together, you may send a gift through either of the accounts below.",
    ],
    thankYou: "Thank you for your love, your prayers and your generosity.", // "" hides the line
    signOff: "With joyful hearts,",
    signature: "{groom} & {bride}", // "" falls back to "{groom} & {bride}" nicknames
    // Colors — any CSS color or a palette token from app/globals.css (e.g. "var(--color-motif-accent)")
    // Light motif: white / sage surfaces, charcoal text, yellow + orange accents; burgundy for buttons only
    colors: {
      title: "var(--color-welcome-text)",                                              // account names, numbers
      script: "color-mix(in srgb, var(--color-motif-silver) 62%, #2E3A4A)",            // drop cap, couple signature (deep sage)
      eyebrow: "color-mix(in srgb, var(--color-motif-silver) 62%, #2E3A4A)",           // small caps labels, icons (deep sage)
      body: "var(--color-welcome-text)",                                               // paragraphs
      soft: "color-mix(in srgb, var(--color-welcome-text) 75%, white)",                // "With joyful hearts," and secondary text
      card: "#FFFFFF",                                                                 // letter card
      cardEdge: "color-mix(in srgb, var(--color-motif-silver) 55%, transparent)",      // card borders (sage)
      accountCard: "color-mix(in srgb, var(--color-motif-silver) 10%, white)",         // e-gift account card (pale mist)
      button: "linear-gradient(180deg, #5B7A99 0%, #4D5C73 55%, #3A4658 100%)",        // selected tab, Save QR, close
      line: "var(--color-motif-silver)",                                               // sage dividers
      glow: "color-mix(in srgb, #A7C4C9 30%, transparent)",                            // soft yellow fill (account without a QR)
      accent: "#6A8F98",                                                               // orange: heart, "&"
      highlight: "#A7C4C9",                                                            // yellow: seal ring, diamonds
      background: "var(--color-motif-cream)",                                          // section background
    },
    // E-gift accounts — optional, as many as you like.
    //   showAccounts: false hides the whole block
    //   show:  false hides one account
    //   qr:    "/QR/BPI.jpg" to show a QR image, or "" when you have no QR (card shows name + number only).
    //          Guests can tap the QR to enlarge it and save it with the "Save QR" button.
    //   accountNumber: shown under the name (display only)
    //   With 2+ visible accounts, guests switch between them with a toggle; each shows its QR and a "Save QR" button
    // Both QRs checked by decoding (2026-11-18): BPI.jpg → BPI (BOPIPHMM), "Vv";
    // Gcash.jpg → GCash (GXCHPHM2), "BE*****T D.". Both are InstaPay QRs.
    showAccounts: true,
    accountsTitle: "Send an E-Gift",
    accountsNote: "Scan with any banking or e-wallet app via InstaPay. Tap the QR to enlarge.",
    saveQrLabel: "Save QR",
    zoomNote: "Open your banking or e-wallet app, choose “Scan QR”, and scan this code — or save it and upload it from your gallery.",
    accounts: [
      { show: true, label: "GCash", accountName: "BE*****T D.", accountNumber: "0909 906 ****", qr: "/QR/Gcash.jpg" },
      { show: true, label: "BPI", accountName: "VV", accountNumber: "**** **** **** **006", qr: "/QR/BPI.jpg" },
    ] as { show: boolean; label: string; accountName: string; accountNumber: string; qr: string }[],
    // Leave any path "" to hide that decoration
    decos: { ...SECTION_DECOS },
  },
  // Table finder page (/table — components/table-finder.tsx)
  tableFinder: {
    decos: { ...CORNER_DECOS },
    // "Find Your Table" QR card on the dashboard (components/table-finder-qr-card.tsx)
    // {couple} → "Groom & Bride" nicknames. "" hides a line or image.
    qrCard: {
      coupleNameImage: BRAND.coupleNameImage, // unused: the card sets the names in type like the loader
      coupleImage: "/Details/new-couple.png", // couple illustration beside the text
      eyebrow: "The wedding of",
      title: "Find Your Table",
      script: "please be seated",
      description:
        "Place this code at the entrance. Guests scan it, search their name, and go straight to their table.",
      scanLabel: "Scan to find your table",
      buttonText: "Download QR",
      downloadNote: "Saves a print-ready PNG for signs and table cards.",
      previewText: "Preview seating page",
    },
  },
  // Entourage proposal pages (components/proposal-page.tsx)
  // Text placeholders: {name} = invitee, {role} = role title, {groom} / {bride} = nicknames.
  // Each invitation type has its own wording:
  //   party      → Best Man, Maid/Matron of Honor, Bridesmaid, Groomsman, Little Bride, secondary sponsors
  //   sponsor    → Principal Sponsors (Ninong / Ninang)
  //   bearer     → Ring / Coin / Bible / Herald Bearer
  //   flowerGirl → Flower Girl
  // A list ([...]) shows one paragraph per line; "" or [] hides that part.
  proposal: {
    decos: { ...CORNER_DECOS },
    coupleNameImage: BRAND.coupleNameImage, // unused: names are set in type like the loader
    coupleImage: "/loading/Romantic Anime Bride and Groom.png", // couple illustration above the question
    // Where the couple stand across the illustration (0 = left edge, 0.5 = middle, 1 = right edge);
    // that point is placed in the centre of the arched doorway. This image: veil flows off to the right.
    coupleImageFocusX: 0.35,
    ornament: DECOR.headerOrnament, // small sprig at the top of the card; "" to hide
    // Eucalyptus sprigs on either side of the couple name; "" to hide one
    nameDecos: { left: DECOR.sideLeft, right: DECOR.sideRight },
    showDate: true, // big date under the couple name (Month / Day / Day-number / Time / Year)
    // Use "Maid of Honor" for unmarried, "Matron of Honor" for married
    honorAttendant: "Maid of Honor" as "Matron of Honor" | "Maid of Honor",
    roles: proposalRoleDefinitions,
    roleIdAliases: proposalRoleIdAliases,
    // Shared labels used on every invitation.
    // Placeholders: {name} invitee, {role} role title, {groom} / {bride} nicknames.
    labels: {
      headerEyebrow: "A Personal Invitation",
      headerScript: "written just for you",
      saveTheDate: "Save the Date",
      roleOffered: "Your role",
      preparedFor: "Written for",
      askQuestion: "Will you be our",
      registeredName: "Your name on our list",
      returnButton: "Return to Our Wedding Page",
      saving: "Saving...",
      sending: "Sending...",
      sendButton: "Send My Response",
      goBack: "Go Back",
      saveError: "We couldn't save your response just now. Please try again.",
      // Shown when the invite link has no name and the guest says yes
      nameForm: {
        title: "You Said Yes",
        script: "our hearts are full",
        subheader: "Just one little thing",
        body: "We're so happy to have you with us! How would you like your name to appear on our invitation and guest list?",
        label: "Your Preferred Name",
        placeholder: "e.g. Tita Maria Clara / Mr. James Reyes",
        required: "Please type your preferred name so we can include you properly.",
        submit: "Confirm My Name",
        cancel: "Cancel",
      },
    },
    copy: {
      party: {
        greeting: "Dear",
        intro: [
          "Before anything else, we wanted you to hear this from us personally.",
          "We're getting married! After everything we've shared so far, we're ready to begin the next chapter of our lives together, and we couldn't wait to tell you.",
        ],
        body: [
          "This little letter isn't a general invitation. We wrote it with you in mind.",
          "When we pictured our wedding day, we thought about the people who have walked with us, laughed with us and cheered us on. Your name came up right away.",
          "We would love for you to be more than a guest. We'd love you right beside us, sharing the nerves, the joy, the happy tears and every memory we'll keep from that day.",
        ],
        askLead: "So, with all our hearts, we'd like to ask you",
        askNote:
          "We know it takes a bit of your time and effort, and we don't take that lightly. More than anything, we just want you there with us, celebrating this moment together.",
        yesButton: "Yes, I'd Love To!",
        noButton: "I Can't, But With Love",
        signOff: "With all our love,",
        yes: {
          title: "You Said Yes",
          script: "thank you",
          subheader: "You just made our day",
          roleLine: "Standing with us as our {role}",
          body: [
            "Thank you, {name}. Knowing you'll be right beside us makes our wedding feel even more like us. We can't wait to celebrate, laugh, and make memories with you. We'll be in touch soon with all the little details!",
          ],
          signOff: "With so much love,",
        },
        no: {
          title: "Thank You",
          script: "for telling us",
          subheader: "We completely understand",
          body: [
            "Thank you for taking the time to read our letter and think it over. There are truly no hard feelings. Whether you're beside us or cheering from wherever you are, we're grateful to have you in our lives.",
          ],
        },
        sent: {
          title: "Response Sent",
          script: "with love",
          subheader: "Your reply has reached us",
          body: [
            "We hope you'll still celebrate with us in your own way. Your love and good wishes mean the world to us.",
          ],
          signOff: "With love and warmest wishes,",
        },
      },
      sponsor: {
        greeting: "Dear",
        intro: [
          "We wanted to share some happy news with you, and we wanted you to hear it from us first.",
          "We're getting married, and we're about to begin a new life together as husband and wife.",
        ],
        body: [
          "This letter is not a general invitation. It's a personal request, written especially for you.",
          "As we prepare for this day, we keep thinking of the people we look up to. You have shown us, in ways you may not even realize, what a loving and faithful life looks like.",
          "To us, a {role} is more than a name in our program. It is someone whose wisdom we trust, whose prayers we hold dear, and whose example we hope to follow as we build our own home.",
        ],
        askLead: "With deep respect and sincerity, we'd like to ask you",
        askNote: "Having you stand with us, and having your blessing on our marriage, would mean more to us than we can say.",
        yesButton: "Yes, I'd Be Honored 🤍",
        noButton: "I Can't, But With Love",
        signOff: "With love and respect,",
        yes: {
          title: "You Said Yes",
          script: "thank you",
          subheader: "We are truly honored",
          roleLine: "Our {role}",
          body: [
            "Thank you, {name}, for accepting this role with such an open heart. Your guidance and prayers mean so much to us, and we're grateful to begin our marriage with you beside us. We'll reach out soon with the details.",
          ],
          signOff: "With love and heartfelt gratitude,",
        },
        no: {
          title: "Thank You",
          script: "for your kindness",
          subheader: "We completely understand and respect your decision",
          body: [
            "Thank you for reading our letter and giving our request your thought. There are no hard feelings at all. We're simply grateful for you, and we'd be happy to have your prayers and blessings in whatever way you can share them.",
          ],
        },
        sent: {
          title: "Response Sent",
          script: "with gratitude",
          subheader: "Your reply has reached us",
          body: [
            "Thank you for being part of our story. Your love and good wishes mean the world to us.",
          ],
          signOff: "With love and warmest wishes,",
        },
      },
      bearer: {
        greeting: "Hi",
        intro: [
          "Guess what? We have the happiest news, and we wanted to tell you first! 🤍",
          "{groom} & {bride} are getting married!",
        ],
        body: [
          "Our wedding is going to be a very special day, and it wouldn't feel complete without you there with us.",
        ],
        askLead: "So we have a super important question, just for you:",
        askNote: "You'd get to walk down the aisle and carry something very precious for our ceremony. We think you'd be amazing at it!",
        yesButton: "Yes, I'd Love To! 🤍",
        noButton: "Maybe Next Time 🤍",
        signOff: "With lots of love,",
        yes: {
          title: "Yay!",
          script: "you said yes!",
          subheader: "You're officially on our team!",
          roleLine: "Our {role}",
          body: [
            "We're so excited to have you as our {role}! We can't wait to see you walk down the aisle. You have a very special job, and we know you'll do great. See you on our big day! 🤍",
          ],
          signOff: "With lots of love,",
        },
        no: {
          title: "That's Okay!",
          script: "we understand",
          subheader: "No worries at all 😊",
          body: [
            "Thank you for thinking about being our {role}. You are special to us no matter what, and we'd love to celebrate with you either way.",
          ],
        },
        sent: {
          title: "Response Sent",
          script: "thank you",
          subheader: "Thanks for letting us know",
          body: ["You are so special to us, and we can't wait to celebrate with you."],
          signOff: "With lots of love,",
        },
      },
      flowerGirl: {
        greeting: "Hi",
        intro: [
          "Guess what? We have the happiest news, and we wanted to tell you first! 🤍",
          "{groom} & {bride} are getting married!",
        ],
        body: [
          "Our wedding needs a little extra sweetness, lots of smiles, and a sprinkle of magic. We thought of you right away.",
        ],
        askLead: "And we have a very special role we'd love for you to have:",
        askNote: "You'd get to walk down the aisle before the bride and make our day even more beautiful. We think you'd be perfect!",
        yesButton: "Yes, I'd Love To! 🌸",
        noButton: "Maybe Next Time 🤍",
        signOff: "With lots of love,",
        yes: {
          title: "Yay!",
          script: "you said yes!",
          subheader: "We're so happy you'll be our Flower Girl!",
          roleLine: "Our {role}",
          body: [
            "We can't wait to see you walk down the aisle! Have fun, smile big, and enjoy every moment. See you on our big day! 🤍",
          ],
          signOff: "With lots of love,",
        },
        no: {
          title: "That's Okay!",
          script: "we understand",
          subheader: "No worries at all 😊",
          body: [
            "Thank you for thinking about being our Flower Girl. You are special to us no matter what, and we'd love to celebrate with you either way!",
          ],
        },
        sent: {
          title: "Response Sent",
          script: "thank you",
          subheader: "Thanks for letting us know",
          body: ["You are so special to us, and we can't wait to celebrate with you."],
          signOff: "With lots of love,",
        },
      },
    },
  },
  details: {
    rsvp: { ...RSVP },
  },
  contact: {
    bridePhone: "to be announced",
    groomPhone: "to be announced",
    email: "to be announced",
  },
  giftRegistry: {
    // QR_1:{
    // id: "BPI",
    // src: "/QR/BPI.png",
    // label: "BPI",
    // accountNumber: "KAMS : ***********569",
    // },
    // QR_2:{
    // id: "MariBank",
    // src: "/QR/MariBank.png",
    // label: "MariBank",
    // accountNumber: "****7672",
    // }
    // ,
    // QR_3:{
    // id: "Gcash",
    // src: "/QR/pleaseProvideQR.png",
    // label: "Gcash",
    // accountNumber: "to be announced",
    // }
  },
  // Built from QUICK SETUP — edit the values at the top of the file
  ceremony: {
    location: CEREMONY_VENUE.name,
    venue: CEREMONY_VENUE.address,
    map: CEREMONY_VENUE.map,
    date: WEDDING_DATE,
    day: WEDDING_DAY,
    time: TIMES.ceremony,
    entourageTime: TIMES.entourageCall,
    guestsTime: TIMES.guestArrival,
    image: CEREMONY_VENUE.photos,
  },
  reception: {
    location: RECEPTION_VENUE.name,
    venue: RECEPTION_VENUE.address,
    map: RECEPTION_VENUE.map,
    date: WEDDING_DATE,
    day: WEDDING_DAY,
    time: TIMES.reception,
    image: RECEPTION_VENUE.photos,
  },
  dressCode: {
    theme: "Whimsical Spring Minimalist",
    sponsors: {
      title: "Sponsors",
      ninang: {
        label: "Ninang",
        description: "Long gown in the shade of silver gray.",
        image: "/Details/Ninang.png",
        palette: ["#CDD2D8", "#C0C0C0", "#A9A9A9", "#969090", "#8C8686"],
      },
      ninong: {
        label: "Ninong",
        description: "Barong Tagalog and black slacks.",
        image: "/Details/Ninong.png",
        palette: ["#89A9CD", "#B6CAE0", "#E1E4E9"],
      },
    },
    entourage: {
      title: "Entourage",
      bridesmaid: {
        label: "Bridesmaids",
        description: "Long gown that suits our color motif.",
        image: "/Details/bridesmaid.png",
        palette: ["#B4A3D4", "#C8A2C8"],
      },
      groomsmen: {
        label: "Groomsmen",
        description: "Long sleeve Barong Tagalog and black slacks.",
        image: "/Details/Groomsmen.png",
        palette: ["#89A9CD", "#B6CAE0", "#E1E4E9"],
      },
    },
    guests: {
      title: "Guests",
      label: "Guests",
      description: "Casual attire: Whimsical Spring.",
      image: "/Details/guest.png",
      palette: ["#436183", "#7499C3", "#C5D3E3", "#A1B5CB", "#E2E9F2"],
    },
    paletteNote:
      "Our theme is Whimsical Spring Minimalist. Entourage: women, a flowy spring sage green dress, strictly floor length; gentlemen, a black and white suit, a white and gray suit, or sage green long sleeves with gray or brown pants — strictly no rubber shoes. Guests: casual attire, Whimsical Spring.",
    closing:
      "Thank you for helping us bring our wedding vision to life. We can't wait to celebrate with you!",
    note: "We kindly request our guests to dress in attire following our Whimsical Spring Minimalist palette.",
  },
  narratives: {
    ourStory: `Ang kuwento ng aming pag-iibigan ay mahihahalintulad namin sa isang nobelang punong-puno ng kaganapan. Bawat kabanata ay may kuwento ngunit sa pinakahuling yugto nito ay masusumpungan pa rin namin isa’t isa at mananaig pa rin ang dalawang pusong sinubok man ng panahon sa kanilang nakaraan ngunit nahanap pa rin ang liwanag at kasagutan na matagal na nilang inaasam… ang mahanap ang tunay at wagas na pag-iibigan.

Sa loob ng isang taon na pagmamahalan, sa wakas magaganap o mangyayari na ang aming planong pag-iisang dibdib. Malayo na ang aming narating ngunit batid naming malayo pa ang aming babagtasin tungo sa pangarap namin… ang magkaroon ng masaya at payapang pamilya. Mamahalin namin ang isa’t isa hanggang sa aming huling paghinga, ngunit batid naming mas mahal kami ng Diyos na Siyang nakapagitna at Siyang may akda sa kuwentong pagmamahalan nina Benedict at Olivia.`,
    groom: `Bata pa lamang kami nang magkrus ang aming mga landas sa tulong ng larong chess. Hinding-hindi ko malilimutan ang araw na napahanga ko siya sa aking paglalaro—ang mismong sandali na iyon ang naging dahilan upang tawagin niya akong “master”. Noong una, bihira lamang kaming mag-usap sa Facebook sapagkat hindi kami ganoon kalapit sa isa't isa; isang simpleng kumustahan lamang tapos taon na naman ang aabutin bago ulit magkaroon ng kumbersasyon. Wala pa man akong ganap na nauunawaan sa kahulugan ng pag-ibig sa mga panahong iyon, napatunayan kong ang tamang panahon lamang pala ang may kakayahang magpalitaw sa taong itinakda para sa iyo.`,
    bride: `Isang mahalumigmig na umaga noong Setyembre 3, 2026 sa Lungsod ng Baguio, nagtungo kami sa Mirador Heritage and Eco-Spirituality Park—ang mismong araw na itinakda ng Maykapal upang hilingin ang kanyang kamay sa pag-iisang-dibdib. Sa harap ng altar, lumuhod ako habang nakatitig sa kanyang mga mata at mahigpit na hawak ang singsing. Sa kanyang matamis na pagbigkas ng salitang “oo”, naging saksi ang Langit sa pagbubukas ng isang bagong kabanata ng aming buhay.`,
  },
  colors: {
    primary: "#5B7A99", // terracotta
    secondary: "#F7F4EE", // blush ivory
  },
  // Wedding playlist (components/sections/wedding-playlist.tsx). {couple} → "Groom & Bride" nicknames.
  playlist: {
    eyebrow: "Our Soundtrack",
    title: "A Playlist from our hearts",
    script: "songs of our love",
    subtitle: "Songs that have been part of our journey together",
    // Shown on the playlist card
    cardEyebrow: "Spotify Playlist",
    playlistName: `${COUPLE_LABEL} Wedding`,
    cardNote: "Press play and listen along — every song holds a little piece of our story.",
    buttonText: "Open in Spotify",
    // CD album art: photo on the sleeve and the disc label ("" = plain sage sleeve)
    coverImage: COUPLE_PHOTOS[2],
    // Corner florals (sized per corner like the loader) — "" hides any of them
    decos: { ...CORNER_DECOS, headerOrnament: DECOR.headerOrnament },
    // Thin double border around the section (false hides it)
    showFrame: true,
    embedUrl:
    //https://open.spotify.com/embed/playlist/5sT43YjdM8pJ3xtEkrxyEY?utm_source=generator&si=e5e64aa63fd04356
      "https://open.spotify.com/embed/playlist/2FUZHCJs6Z5iBvP0rKvQdu?utm_source=generator",
    spotifyUrl: "https://open.spotify.com/playlist/2FUZHCJs6Z5iBvP0rKvQdu",
  },
  // Closing "See you there!" section (components/sections/see-you-there.tsx).
  //   photos mode (loadingScreen.display "photos") → full-screen couple photo
  //   plain mode  (loadingScreen.display "plain")  → botanical card, no photo
  // {couple} → "Groom & Bride" nicknames.
  seeYouThere: {
    titleLine1: "See you",
    titleLine2: "there!",
    // Full-bleed photos: crossfade on mobile, side-by-side triptych on md+ (portrait shots work best)
    photos: [COUPLE_PHOTOS[4], COUPLE_PHOTOS[5], COUPLE_PHOTOS[6]],
    photoAlt: "{couple}",
    eyebrow: "Until we meet",
    script: "with love, {couple}", // "" hides it
    message: "We can't wait to celebrate this beautiful day with you.", // "" hides it
    // Plain mode
    plain: {
      eyebrow: "Until we meet",
      script: "with love, {couple}",
      message: "We can't wait to celebrate this beautiful day with you.",
      // Corner florals — top two here, bottom two on the footer below; "" hides any of them
      decos: { ...CORNER_DECOS, footerVine: DECOR.headerOrnament },
      // Thin double border around See You There + footer (false hides it)
      showFrame: true,
    },
  },
  // Footer (components/sections/footer.tsx).
  // {couple} → "Groom & Bride" nicknames, {year} → current year. Date comes from ceremony, deadline from details.rsvp.
  footer: {
    showMonogram: true, // couple.monogram, tinted to the motif
    dateLabel: "Wedding Date",
    // Ceremony & reception at a glance (times and places come from ceremony / reception)
    summary: {
      show: true,
      ceremonyLabel: "Ceremony",
      receptionLabel: "Reception",
    },
    noteTitle: "A Note From Us",
    // Typed out one after another
    quotes: [
      '"I have found the one whom my soul loves." – Song of Solomon 3:4',
      "Welcome to our wedding website! We've found a love that's a true blessing, and we give thanks to God for writing the beautiful story of our journey together.",
      "Thank you for your love, prayers, and support. We can't wait to celebrate this joyful day together!",
    ],
    rsvp: {
      show: true,
      title: "RSVP Deadline",
      label: "Please respond by",
      note: "Please confirm your attendance by this date.",
      button: "Tap here to respond",
      href: "#guest-list",
    },
    // Social links — replace each href with your own profile link.
    //   show: false hides one; platforms: facebook | instagram | tiktok | youtube | twitter | threads | messenger | email
    //   email: use "mailto:you@example.com"; messenger: use "https://m.me/yourpage"
    followTitle: "Follow Us",
    followNote: "Share your photos and tag us — we'd love to see the day through your eyes.",
    socials: [
      { show: true, platform: "facebook", href: "https://www.facebook.com" },
      { show: true, platform: "instagram", href: "https://www.instagram.com/" },
      { show: true, platform: "tiktok", href: "https://www.tiktok.com/" },
      { show: true, platform: "youtube", href: "https://www.youtube.com" },
      { show: true, platform: "twitter", href: "https://x.com/" },
      { show: false, platform: "threads", href: "https://www.threads.net/" },
      { show: false, platform: "messenger", href: "https://m.me/" },
      { show: false, platform: "email", href: "mailto:" },
    ] as {
      show: boolean
      platform: "facebook" | "instagram" | "tiktok" | "youtube" | "twitter" | "threads" | "messenger" | "email"
      href: string
    }[],
    quickLinksTitle: "Quick Links",
    links: [
      { label: "Home", href: "#home" },
      { label: "Event Details", href: "#details" },
      { label: "RSVP", href: "#guest-list" },
      { label: "Gallery", href: "#gallery" },
      { label: "Messages", href: "#messages" },
      { label: "FAQ", href: "#faq" },
    ],
    copyright: "© {year} {couple} — crafted with love, prayers, and gratitude.",
    tagline: "This celebration site was designed to share our story and joy with you.",
    credit: {
      show: true,
      developedBy: "Developed by",
      developerName: "Lance Valle",
      developerUrl: "https://lance28-beep.github.io/portfolio-website/",
      promoText: "Want a website like this? Visit",
      promoName: "Wedding Invitation Naga",
      promoUrl: "https://www.facebook.com/WeddingInvitationNaga",
    },
    // Corner florals — bottom two here, top two on See You There above; "" hides any of them
    decos: { ...CORNER_DECOS, headerOrnament: DECOR.headerOrnament },
    // Thin double border when the footer is shown on its own (false hides it)
    showFrame: true,
  },
  // Snap & Share (components/sections/snap-share.tsx). {couple} → "Groom & Bride" nicknames.
  snapShare: {
    googleDriveLink:
      "https://weduploader.com/upload/x2kqPwdYOMbQ5Dto?utm_source=site&utm_medium=qrcode&utm_campaign=dashboard&utm_content=x2kqPwdYOMbQ5Dto",
    albumQR: "/QR/AlbumQR.png",
    hashtag: HASHTAGS,
    instructions: "Please scan this QR Code and upload the photos and videos you have taken during our wedding reception. We are delighted to see your snaps too!",
    title: "Snap and Share",
    subtitle: "Share your memories",
    // One line per line of the verse (snap-share.tsx keeps the line breaks); the hashtag is shown right under it
    description:
      "After our unplugged ceremony,\nhelp us capture and share our\nprecious moments using our\nofficial wedding hashtag:",
    // "Our Favorite Moments" photo card — always hidden when loadingScreen.display is "plain"
    moments: {
      show: true,
      title: "Our Favorite Moments",
      caption: "Share your snapshots to be featured in our keepsake gallery.",
      // 3 portrait photos: one tall feature on the left, two stacked on the right
      images: [
        "/mobile-background/couple (1).webp",
        "/mobile-background/couple (2).webp",
        "/mobile-background/couple (12).webp",
      ],
    },
    website: {
      show: true,
      title: "Share Our Wedding Website",
      description:
        "Spread the word about {couple}'s celebration. Share this QR code so friends and family can join us.",
      downloadButton: "Download QR",
      note: "Scan with any camera app to open the full invitation and schedule.",
    },
    hashtags: {
      show: true,
      title: "Wedding Hashtags",
      copy: "Copy",
      copied: "Copied",
      copyAll: "Copy All",
      allCopied: "All Copied!",
    },
    social: {
      show: true,
      title: "Share on Social Media",
      description: "Help spread the word about {couple}'s wedding across your favorite platforms.",
      // Remove any you don't want: "instagram" | "facebook" | "tiktok" | "twitter"
      platforms: ["instagram", "facebook", "tiktok", "twitter"] as ("instagram" | "facebook" | "tiktok" | "twitter")[],
      shareText: "Celebrate {couple}'s wedding! Explore the details and share your special memories:",
    },
    // Shown only when googleDriveLink is set
    upload: {
      badge: "Upload Your Photos & Videos",
      scanNote: "Scan with your camera app",
      copyLink: "Copy Link",
      copied: "Copied!",
      downloadQr: "Download QR",
      uploadButton: "Upload Photos",
    },
    closing:
      "Thank you for helping make {couple}'s wedding celebration memorable. Your photos and messages create beautiful memories we will treasure for a lifetime.",
    closingTag: "Thank you for sharing the joy",
    // "Puhon" banner — text comes from loveStory.closing*; photos crossfade behind it
    puhon: {
      show: true,
      images: [
        "/desktop-background/couple (3).webp",
        "/desktop-background/couple (22).webp",
        "/desktop-background/couple (17).webp",
      ],
      intervalMs: 5000, // time each photo stays before fading to the next
    },
  },
  accommodation: {
    coordinator: {
      name: RSVP.coordinator,
      phone: RSVP.phone,
    },
    hotels: [
      {
        name: "La Luna Resort",
        discount: "Offered 20% discount for early booking",
        facebook: "https://www.facebook.com/lalunabeachresortofficial",
      },
      {
        name: "GOSAM Beach Resort",
        discount: "Offered 10% discount",
        facebook: "https://www.facebook.com/profile.php?id=100083461714073",
      },
      {
        name: "Calicoan Villa",
        discount: "Offered 10% discount",
        facebook: "https://www.facebook.com/CalicoanVilla",
      },
      {
        name: "G Camp Beachfront",
        discount: "Offered 10% discount",
        facebook: "https://www.facebook.com/profile.php?id=100085772194096",
      },
      {
        name: "Punta Viajero Beach Resort",
        discount: "Offered 15% discount",
        phone: "0932 214 6408",
        facebook: "https://www.facebook.com/puntoviajeroresort",
      },
      { name: "Balay Sunset" },
      { name: "Balay Pacifico" },
      { name: "Casa Nala" },
      { name: "The Grey Inn" },
    ],
    carRentals: [
      {
        name: "Apex Car Rental Tacloban",
        facebook: "https://www.facebook.com/profile.php?id=61574882327115",
      },
      {
        name: "Cassey Wheels Car Rental",
        facebook: "https://www.facebook.com/search/top?q=casseywheels%20car%20rental",
      },
    ],
  },
}

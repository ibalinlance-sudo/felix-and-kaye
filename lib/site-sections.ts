// Sections of the invitation page, shared by the page (components/invitation-page.tsx) and the
// dashboard's Site content tab. The hero and footer are pinned; everything else can be reordered.

export interface SiteSection {
  id: string
  label: string
  /** Keys of content/site.ts that hold this section's wording and images */
  configKeys: string[]
  /** Shown in the dashboard when the section takes its text from elsewhere */
  note?: string
}

export interface SectionPart {
  /** "<section>:<part>", e.g. "details:attire" */
  id: string
  label: string
}

export const HERO_SECTION: SiteSection = {
  id: "hero",
  label: "Hero",
  configKeys: ["homeHero"],
  note: "Date, time and venue come from the wedding details.",
}

export const FOOTER_SECTION: SiteSection = {
  id: "footer",
  label: "Footer",
  configKeys: ["footer"],
}

export const REORDERABLE_SECTIONS: SiteSection[] = [
  { id: "welcome", label: "Welcome", configKeys: ["welcome"] },
  { id: "loveStory", label: "Love story", configKeys: ["loveStory"] },
  {
    id: "countdown",
    label: "Countdown",
    configKeys: [],
    note: "Shows the wedding date and couple names from the wedding details.",
  },
  { id: "gallery", label: "Gallery", configKeys: ["gallery"] },
  {
    id: "messages",
    label: "Messages",
    configKeys: ["messageWall"],
    note: "Write {couple} where the couple's names should appear. Guests' messages themselves are in the Guest Messages tab.",
  },
  {
    id: "details",
    label: "Event details",
    configKeys: ["eventDetails", "ceremony", "reception"],
    note: "Ceremony and reception (venue, address, map, photos, times, date) are also used by the hero, countdown, timeline and footer. Edits here take priority over the wedding details sheet.",
  },
  { id: "weddingTimeline", label: "Wedding timeline", configKeys: ["weddingTimeline"] },
  {
    id: "entourage",
    label: "Entourage",
    configKeys: ["entourage"],
    note: "Names come from the entourage Google Sheet.",
  },
  { id: "guestList", label: "RSVP", configKeys: ["rsvp"] },
  { id: "bookOfGuestsFaq", label: "Book of Guests & FAQ", configKeys: ["bookOfGuests", "faq"] },
  { id: "registry", label: "Registry", configKeys: ["registry"] },
  { id: "playlist", label: "Playlist", configKeys: ["playlist"] },
  { id: "snapShare", label: "Snap & share", configKeys: ["snapShare"] },
  { id: "seeYouThere", label: "See you there", configKeys: ["seeYouThere"] },
]

/** Settings that aren't a section on the page (listed under "Settings" in the dashboard) */
export const LINK_PREVIEW_SECTION: SiteSection = {
  id: "linkPreview",
  label: "Link preview",
  configKeys: ["linkPreview"],
  note: "What people see when the invitation link is shared on Facebook, Messenger, Viber or WhatsApp.",
}

export const ALL_SECTIONS: SiteSection[] = [HERO_SECTION, ...REORDERABLE_SECTIONS, FOOTER_SECTION, LINK_PREVIEW_SECTION]

const REORDERABLE_IDS = new Set(REORDERABLE_SECTIONS.map((section) => section.id))

/** Known reorderable ids only, no duplicates (the hero and footer can't be hidden) */
export function normalizeHiddenSections(hidden: unknown): string[] {
  if (!Array.isArray(hidden)) return []
  return [...new Set(hidden.filter((id): id is string => typeof id === "string" && REORDERABLE_IDS.has(id)))]
}

/** Known ids only, no duplicates, and any section missing from the saved order added at the end */
export function normalizeSectionOrder(order: unknown): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  if (Array.isArray(order)) {
    for (const id of order) {
      if (typeof id === "string" && REORDERABLE_IDS.has(id) && !seen.has(id)) {
        seen.add(id)
        result.push(id)
      }
    }
  }
  for (const section of REORDERABLE_SECTIONS) {
    if (!seen.has(section.id)) result.push(section.id)
  }
  return result
}

/* ── Parts that can be hidden inside a section ──────────────────────────────────────────────
   Each id is also a data-part="…" attribute on that block in the section's component; the page
   hides the ones listed in siteConfig.hiddenParts (components/invitation-page.tsx). */
const part = (id: string, label: string): SectionPart => ({ id, label })

export const SECTION_PARTS: Record<string, SectionPart[]> = {
  hero: [
    part("hero:cover", "Cover photo"),
    part("hero:title", "“You’re invited” title"),
    part("hero:eyebrow", "“We are getting married” line"),
    part("hero:date", "Date"),
    part("hero:meta", "Time & venue"),
    part("hero:countdown", "Countdown bar"),
    part("hero:corners", "Corner decorations"),
  ],
  welcome: [
    part("welcome:title", "Title"),
    part("welcome:quote", "Bible verse"),
    part("welcome:body", "Message"),
    part("welcome:signoff", "Sign-off"),
  ],
  loveStory: [part("loveStory:header", "Title & intro"), part("loveStory:closing", "Closing")],
  countdown: [
    part("countdown:monogram", "Monogram"),
    part("countdown:header", "Title"),
    part("countdown:timer", "Countdown numbers"),
    part("countdown:date", "Date card"),
  ],
  gallery: [part("gallery:header", "Title")],
  messages: [
    part("messages:header", "Title & intro"),
    part("messages:form", "Message form"),
    part("messages:wall", "Message wall"),
  ],
  details: [
    part("details:header", "Title & verse"),
    part("details:venues", "Venue cards"),
    part("details:attire", "Attire guidelines"),
    part("details:reminders", "Gentle reminders"),
  ],
  weddingTimeline: [part("weddingTimeline:header", "Title"), part("weddingTimeline:timeline", "Timeline")],
  bookOfGuestsFaq: [
    part("bookOfGuests:header", "Book of Guests title"),
    part("bookOfGuests:stats", "Guest count card"),
    part("bookOfGuests:list", "Guest names"),
    part("faq:header", "FAQ title"),
    part("faq:questions", "FAQ questions"),
  ],
  registry: [
    part("registry:header", "Title"),
    part("registry:letter", "Letter message"),
    part("registry:accounts", "E-gift accounts"),
    part("registry:signoff", "Sign-off"),
  ],
  playlist: [part("playlist:header", "Title"), part("playlist:player", "Playlist card")],
  snapShare: [
    part("snapShare:title", "Title"),
    part("snapShare:description", "Description"),
    part("snapShare:hashtag", "Hashtag"),
    part("snapShare:photos", "Photos"),
  ],
  footer: [
    part("footer:header", "Monogram & names"),
    part("footer:note", "Note from us"),
    part("footer:date", "Date & RSVP"),
    part("footer:summary", "Day at a glance"),
    part("footer:links", "Social & quick links"),
    part("footer:bottom", "Bottom bar"),
  ],
}

const PART_IDS = new Set(Object.values(SECTION_PARTS).flatMap((parts) => parts.map((p) => p.id)))

/** Known part ids only, no duplicates */
export function normalizeHiddenParts(hidden: unknown): string[] {
  if (!Array.isArray(hidden)) return []
  return [...new Set(hidden.filter((id): id is string => typeof id === "string" && PART_IDS.has(id)))]
}

/** CSS that hides the given parts (ids are validated, so they're safe inside the selector) */
export function hiddenPartsCss(hidden: unknown): string {
  return normalizeHiddenParts(hidden)
    .map((id) => `[data-part="${id}"]{display:none!important}`)
    .join("")
}


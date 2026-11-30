// Dashboard → Site content → Text style: per-section font, style, size and colour for headings
// and body text. Saved in siteConfig.textStyles and applied by components/invitation-page.tsx as
// one generated stylesheet scoped to each section's element.

export interface TextStyle {
  /** Font id from FONT_OPTIONS ("" keeps the section's own font) */
  font: string
  /** "" keeps the section's own; otherwise normal / italic */
  fontStyle: "" | "normal" | "italic"
  /** Percent of the normal size (100 = unchanged) */
  size: number
  /** "#RRGGBB" or "" to keep the section's own colour */
  color: string
}

export interface SectionTextStyle {
  heading: TextStyle
  body: TextStyle
}

export const EMPTY_TEXT_STYLE: TextStyle = { font: "", fontStyle: "", size: 100, color: "" }
export const EMPTY_SECTION_TEXT_STYLE: SectionTextStyle = { heading: EMPTY_TEXT_STYLE, body: EMPTY_TEXT_STYLE }

export const SIZE_MIN = 70
export const SIZE_MAX = 150

/** Fonts already loaded on every page (app/globals.css @font-face, app/layout.tsx variables) */
export const FONT_OPTIONS: { id: string; label: string; family: string }[] = [
  { id: "seasons", label: "The Seasons (elegant capitals)", family: "'The Seasons', Georgia, serif" },
  { id: "script", label: "Above the Beyond (script)", family: "'Above the Beyond', cursive" },
  { id: "greatVibes", label: "Great Vibes (script)", family: "var(--font-serif), cursive" },
  { id: "cinzel", label: "Cinzel (classic capitals)", family: "var(--font-cinzel), Georgia, serif" },
  { id: "goudy", label: "Goudy (book serif)", family: "'SortsMillGoudy', Georgia, serif" },
  { id: "inter", label: "Inter (clean sans-serif)", family: "var(--font-inter), system-ui, sans-serif" },
]

const FONT_BY_ID = new Map(FONT_OPTIONS.map((f) => [f.id, f]))

/** Each section's element on the page */
export const SECTION_SELECTORS: Record<string, string> = {
  hero: "#home",
  welcome: "#welcome",
  loveStory: "#love-story",
  countdown: "#countdown",
  gallery: "#gallery",
  messages: "#messages",
  details: "#details",
  weddingTimeline: "#wedding-timeline",
  entourage: "#entourage",
  guestList: "#guest-list",
  bookOfGuestsFaq: "#guests, #faq",
  registry: "#registry",
  playlist: "#playlist",
  snapShare: "#snap-share",
  seeYouThere: "#see-you-there",
  footer: "#site-footer",
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function normalizeTextStyle(raw: unknown): TextStyle {
  if (!isObject(raw)) return EMPTY_TEXT_STYLE
  const font = typeof raw.font === "string" && FONT_BY_ID.has(raw.font) ? raw.font : ""
  const fontStyle = raw.fontStyle === "normal" || raw.fontStyle === "italic" ? raw.fontStyle : ""
  const sizeNum = Number(raw.size)
  const size = Number.isFinite(sizeNum) ? Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, sizeNum))) : 100
  const color = typeof raw.color === "string" && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color.toUpperCase() : ""
  return { font, fontStyle, size, color }
}

export function isDefaultTextStyle(style: TextStyle) {
  return !style.font && !style.fontStyle && style.size === 100 && !style.color
}

/** Known sections only, valid values only; sections left fully default are dropped */
export function normalizeTextStyles(raw: unknown): Record<string, SectionTextStyle> {
  if (!isObject(raw)) return {}
  const result: Record<string, SectionTextStyle> = {}
  for (const [id, value] of Object.entries(raw)) {
    if (!(id in SECTION_SELECTORS) || !isObject(value)) continue
    const style = { heading: normalizeTextStyle(value.heading), body: normalizeTextStyle(value.body) }
    if (!isDefaultTextStyle(style.heading) || !isDefaultTextStyle(style.body)) result[id] = style
  }
  return result
}

const HEADINGS = ":is(h1,h2,h3,h4)"
// Outermost body-text blocks only, so a size change isn't applied twice to nested ones
const BODY_TAGS = "p,li,blockquote,figcaption,label,dd"
const BODY = `:is(${BODY_TAGS}):not(:is(${BODY_TAGS},h1,h2,h3,h4) *)`

function rules(scopes: string[], target: string, style: TextStyle) {
  const el = scopes.map((s) => `${s} ${target}`).join(",")
  const withChildren = scopes.flatMap((s) => [`${s} ${target}`, `${s} ${target} *`]).join(",")
  const out: string[] = []
  const decl: string[] = []
  const font = FONT_BY_ID.get(style.font)
  if (font) decl.push(`font-family:${font.family}!important`)
  if (style.fontStyle) decl.push(`font-style:${style.fontStyle}!important`)
  if (style.color) decl.push(`color:${style.color}!important`, `-webkit-text-fill-color:${style.color}!important`)
  if (decl.length) out.push(`${withChildren}{${decl.join(";")}}`)
  if (style.size !== 100) out.push(`${el}{zoom:${style.size / 100}}`)
  return out.join("")
}

/** One stylesheet for every section's saved text style (values are validated above) */
export function textStylesCss(raw: unknown): string {
  return Object.entries(normalizeTextStyles(raw))
    .map(([id, style]) => {
      const scopes = SECTION_SELECTORS[id].split(",").map((s) => s.trim())
      return rules(scopes, HEADINGS, style.heading) + rules(scopes, BODY, style.body)
    })
    .join("")
}

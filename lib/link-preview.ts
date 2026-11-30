// What shows when the invitation link is shared (Facebook, Messenger, Viber, WhatsApp, X):
// content/site.ts → linkPreview, with any dashboard edits (Site content → Link preview) on top.

import { siteConfig, canonicalSiteUrl } from "@/content/site"
import { deepMerge, fetchSiteContentOverrides } from "@/lib/site-content"

// Dashboard edits reach the preview within this many seconds (pages stay statically cached)
const PREVIEW_REVALIDATE_SECONDS = 300

export interface ResolvedLinkPreview {
  title: string
  description: string
  /** Absolute https URLs — forwarded messages are re-scraped without the original page */
  image: string
  imageSquare: string
  imageType: string
  imageSquareType: string
}

/** og:image:type must match the real file — Facebook / Messenger drop the image on a mismatch */
export function imageTypeOf(url: string) {
  // Dashboard uploads (Drive) are always saved as JPG for link previews
  if (/^https:\/\/lh3\.googleusercontent\.com\//.test(url)) return "image/jpeg"
  return /\.png(\?|$)/i.test(url) ? "image/png" : /\.webp(\?|$)/i.test(url) ? "image/webp" : "image/jpeg"
}

function absolute(url: string) {
  if (/^https?:\/\//i.test(url)) return url
  return `${canonicalSiteUrl}${url.startsWith("/") ? "" : "/"}${encodeURI(url)}`
}

export function fillPreviewText(text: string) {
  const { groomNickname: groom, brideNickname: bride } = siteConfig.couple
  return text
    .split("{couple}").join(`${groom} & ${bride}`)
    .split("{groom}").join(groom)
    .split("{bride}").join(bride)
    .split("{date}").join(siteConfig.wedding.date)
    .split("{venue}").join(siteConfig.ceremony.location || siteConfig.ceremony.venue)
}

export async function getLinkPreview(): Promise<ResolvedLinkPreview> {
  const overrides = await fetchSiteContentOverrides({ revalidate: PREVIEW_REVALIDATE_SECONDS })
  const preview = deepMerge(siteConfig.linkPreview, overrides.sections?.linkPreview)
  const pick = (value: unknown, fallback: string) =>
    typeof value === "string" && value.trim() ? value.trim() : fallback

  const image = absolute(pick(preview.image, siteConfig.linkPreview.image))
  const imageSquare = absolute(pick(preview.imageSquare, siteConfig.linkPreview.imageSquare))
  return {
    title: fillPreviewText(pick(preview.title, siteConfig.linkPreview.title)),
    description: fillPreviewText(pick(preview.description, siteConfig.linkPreview.description)),
    image,
    imageSquare,
    imageType: imageTypeOf(image),
    imageSquareType: imageTypeOf(imageSquare),
  }
}

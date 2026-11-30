// Dashboard → Site content edits ("overrides"), stored in a Google Sheet by
// google-apps-script/site-content.js and laid over content/site.ts when the site loads.

import { siteConfig as baseSiteConfig } from "@/content/site"
import {
  ALL_SECTIONS,
  normalizeHiddenParts,
  normalizeHiddenSections,
  normalizeSectionOrder,
} from "@/lib/site-sections"
import { parseWeddingDate } from "@/lib/wedding-date"
import { type SectionTextStyle, normalizeTextStyles } from "@/lib/site-text-styles"

export interface SiteContentOverrides {
  sectionOrder?: string[]
  /** Sections left off the page */
  hiddenSections?: string[]
  /** Parts hidden inside sections ("details:attire") */
  hiddenParts?: string[]
  /** Heading / body font, style, size and colour per section */
  textStyles?: Record<string, SectionTextStyle>
  /** Edited sections, keyed by content/site.ts key (e.g. "welcome", "gallery") */
  sections?: Record<string, Record<string, unknown>>
}

export const EDITABLE_CONFIG_KEYS = new Set(ALL_SECTIONS.flatMap((section) => section.configKeys))

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Objects merge key by key; arrays and plain values are replaced */
export function deepMerge<T>(base: T, override: unknown): T {
  if (override === undefined) return base
  if (isPlainObject(base) && isPlainObject(override)) {
    const merged: Record<string, unknown> = { ...base }
    for (const [key, value] of Object.entries(override)) {
      merged[key] = key in base ? deepMerge(base[key], value) : value
    }
    return merged as T
  }
  return override as T
}

/** Keeps only what the dashboard is allowed to change */
export function sanitizeOverrides(raw: unknown): SiteContentOverrides {
  if (!isPlainObject(raw)) return {}
  const result: SiteContentOverrides = {}
  if (Array.isArray(raw.sectionOrder)) {
    result.sectionOrder = normalizeSectionOrder(raw.sectionOrder)
  }
  if (Array.isArray(raw.hiddenSections)) {
    result.hiddenSections = normalizeHiddenSections(raw.hiddenSections)
  }
  if (Array.isArray(raw.hiddenParts)) {
    result.hiddenParts = normalizeHiddenParts(raw.hiddenParts)
  }
  if (isPlainObject(raw.textStyles)) {
    result.textStyles = normalizeTextStyles(raw.textStyles)
  }
  if (isPlainObject(raw.sections)) {
    const sections: Record<string, Record<string, unknown>> = {}
    for (const [key, value] of Object.entries(raw.sections)) {
      if (EDITABLE_CONFIG_KEYS.has(key) && isPlainObject(value)) sections[key] = value
    }
    result.sections = sections
  }
  return result
}

export function applySiteContentOverrides<T extends Record<string, unknown>>(
  config: T,
  overrides: SiteContentOverrides,
): T {
  const merged: Record<string, unknown> = { ...config }
  for (const [key, value] of Object.entries(overrides.sections ?? {})) {
    if (EDITABLE_CONFIG_KEYS.has(key)) merged[key] = deepMerge(merged[key], value)
  }
  // A new ceremony / reception date brings its weekday along (unless the weekday was edited too)
  for (const key of ["ceremony", "reception"]) {
    const override = overrides.sections?.[key]
    const event = merged[key]
    const baseEvent = config[key]
    if (!isPlainObject(override) || !isPlainObject(event) || typeof override.date !== "string") continue
    const dayEdited = isPlainObject(baseEvent) && "day" in override && override.day !== baseEvent.day
    if (!dayEdited) {
      const day = parseWeddingDate(override.date).dayOfWeek
      if (day) merged[key] = { ...event, day }
    }
  }

  merged.sectionOrder = normalizeSectionOrder(overrides.sectionOrder ?? merged.sectionOrder)
  merged.hiddenSections = normalizeHiddenSections(overrides.hiddenSections ?? merged.hiddenSections)
  merged.hiddenParts = normalizeHiddenParts(overrides.hiddenParts ?? merged.hiddenParts)
  merged.textStyles = normalizeTextStyles(overrides.textStyles ?? merged.textStyles)
  return merged as T
}

export function siteContentScriptUrl(): string {
  return (baseSiteConfig.googleAPI as { siteContent?: string }).siteContent?.trim() ?? ""
}

/** Saved overrides, or {} when the script isn't set up or can't be reached.
 *  `revalidate` (seconds) caches the result — used for link-preview metadata so pages stay static */
export async function fetchSiteContentOverrides(options: { revalidate?: number } = {}): Promise<SiteContentOverrides> {
  const url = siteContentScriptUrl()
  if (!url) return {}
  try {
    const response = await fetch(
      url,
      options.revalidate ? { next: { revalidate: options.revalidate } } : { cache: "no-store" },
    )
    if (!response.ok) return {}
    const data = await response.json()
    return sanitizeOverrides(data?.overrides)
  } catch (error) {
    console.error("Error fetching site content overrides:", error)
    return {}
  }
}

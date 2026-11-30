"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  CheckCircle,
  ExternalLink,
  EyeOff,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Undo2,
} from "lucide-react"
import { siteConfig as defaultSiteConfig } from "@/content/site"
import { useSiteConfigState } from "@/hooks/use-site-config"
import { cinzel } from "@/lib/fonts"
import { cn } from "@/lib/utils"
import { type SiteContentOverrides, applySiteContentOverrides } from "@/lib/site-content"
import {
  ALL_SECTIONS,
  FOOTER_SECTION,
  HERO_SECTION,
  LINK_PREVIEW_SECTION,
  SECTION_PARTS,
  type SiteSection,
  normalizeHiddenParts,
  normalizeHiddenSections,
  normalizeSectionOrder,
} from "@/lib/site-sections"
import { KEY_NEEDED_EVENT, dashboardKey, uploadImage } from "@/lib/site-content-upload"
import { FieldOptions, ValueEditor, humanize } from "@/components/site-content-fields"
import { MobileSaveBar, PartsPicker, PasswordPrompt, QuickGuide, SectionPicker, SectionRow } from "@/components/site-content-panels"
import { TextStylePanel } from "@/components/site-content-text-style"
import { LinkPreviewPanel } from "@/components/site-content-link-preview"
import { SECTION_SELECTORS, type SectionTextStyle, normalizeTextStyles } from "@/lib/site-text-styles"

// Dashboard → Site content: reorder / hide sections, hide parts of a section, edit each section's
// wording and images, and upload new images (saved via /api/site-content).

const SECTION_BY_ID = new Map(ALL_SECTIONS.map((section) => [section.id, section]))
const sameSet = (a: string[], b: string[]) => [...a].sort().join("|") === [...b].sort().join("|")

export function DashboardSiteContent() {
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)
  const [saved, setSaved] = useState<SiteContentOverrides>({})
  const [order, setOrder] = useState<string[]>(() => normalizeSectionOrder(defaultSiteConfig.sectionOrder))
  const [hidden, setHidden] = useState<string[]>(() => normalizeHiddenSections(defaultSiteConfig.hiddenSections))
  const [hiddenParts, setHiddenParts] = useState<string[]>(() => normalizeHiddenParts(defaultSiteConfig.hiddenParts))
  const [textStyles, setTextStyles] = useState<Record<string, SectionTextStyle>>(() =>
    normalizeTextStyles(defaultSiteConfig.textStyles),
  )
  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({})
  const [selectedId, setSelectedId] = useState<string>(HERO_SECTION.id)
  const [saving, setSaving] = useState(false)
  // Shown when the server rejects the stored dashboard password
  const [needKey, setNeedKey] = useState(false)
  const [keyInput, setKeyInput] = useState("")
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null)
  // Editor helpers: find a setting, and show technical settings
  const [query, setQuery] = useState("")
  const [showAdvanced, setShowAdvanced] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/site-content", { cache: "no-store" })
      const data = await response.json()
      const overrides: SiteContentOverrides = data.overrides ?? {}
      setConfigured(Boolean(data.configured))
      setSaved(overrides)
      setOrder(normalizeSectionOrder(overrides.sectionOrder ?? defaultSiteConfig.sectionOrder))
      setHidden(normalizeHiddenSections(overrides.hiddenSections ?? defaultSiteConfig.hiddenSections))
      setHiddenParts(normalizeHiddenParts(overrides.hiddenParts ?? defaultSiteConfig.hiddenParts))
      setTextStyles(normalizeTextStyles(overrides.textStyles ?? defaultSiteConfig.textStyles))
      setDrafts({})
    } catch {
      setNotice({ type: "error", text: "Couldn't load the saved site content." })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const onKeyNeeded = () => setNeedKey(true)
    window.addEventListener(KEY_NEEDED_EVENT, onKeyNeeded)
    return () => window.removeEventListener(KEY_NEEDED_EVENT, onKeyNeeded)
  }, [])

  // Success messages clear themselves; errors stay until the next action
  useEffect(() => {
    if (notice?.type !== "success") return
    const timer = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Start from what the live site shows (content/site.ts + wedding details sheet + saved edits),
  // so editing one field never overwrites sheet values with the file's defaults
  const { siteConfig: liveConfig, isLoading: liveLoading } = useSiteConfigState()
  const current = useMemo(
    () => applySiteContentOverrides(liveConfig as unknown as Record<string, unknown>, saved),
    [liveConfig, saved],
  )
  const savedOrder = normalizeSectionOrder(saved.sectionOrder ?? defaultSiteConfig.sectionOrder)
  const savedHidden = normalizeHiddenSections(saved.hiddenSections ?? defaultSiteConfig.hiddenSections)
  const savedHiddenParts = normalizeHiddenParts(saved.hiddenParts ?? defaultSiteConfig.hiddenParts)
  const savedTextStyles = normalizeTextStyles(saved.textStyles ?? defaultSiteConfig.textStyles)
  const dirty =
    JSON.stringify(normalizeTextStyles(textStyles)) !== JSON.stringify(savedTextStyles) ||
    order.join("|") !== savedOrder.join("|") ||
    !sameSet(hidden, savedHidden) ||
    !sameSet(hiddenParts, savedHiddenParts) ||
    Object.keys(drafts).length > 0

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [dirty])

  const valueFor = (key: string) => (drafts[key] ?? current[key]) as Record<string, unknown> | undefined

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= order.length) return
    const next = [...order]
    ;[next[index], next[target]] = [next[target], next[index]]
    setOrder(next)
  }

  const toggleIn = (setter: typeof setHidden) => (id: string) =>
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const toggleHidden = toggleIn(setHidden)
  const togglePart = toggleIn(setHiddenParts)

  // Undo: drop this section's unsaved edits
  const discardSection = (section: SiteSection) =>
    setDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !section.configKeys.includes(key))))

  const resetSection = (section: SiteSection) => {
    if (!window.confirm(`Put “${section.label}” back to its original wording and images? You can still undo before saving.`)) return
    const originals = Object.fromEntries(
      section.configKeys.map((key) => [key, (defaultSiteConfig as unknown as Record<string, Record<string, unknown>>)[key]]),
    )
    setDrafts((prev) => ({ ...prev, ...originals }))
  }

  const save = async () => {
    setSaving(true)
    setNotice(null)
    const overrides: SiteContentOverrides = {
      sectionOrder: order,
      hiddenSections: hidden,
      hiddenParts,
      textStyles: normalizeTextStyles(textStyles),
      sections: { ...(saved.sections ?? {}), ...drafts },
    }
    try {
      const response = await fetch("/api/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-dashboard-key": dashboardKey() },
        body: JSON.stringify({ overrides }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.status === 401) setNeedKey(true)
      if (!response.ok) throw new Error(result.error || "Save failed")
      setSaved(result.overrides ?? overrides)
      setDrafts({})
      setNotice({ type: "success", text: "Saved! Reload the invitation to see your changes." })
    } catch (err) {
      setNotice({ type: "error", text: err instanceof Error ? err.message : "Save failed" })
    } finally {
      setSaving(false)
    }
  }

  const submitKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!keyInput) return
    sessionStorage.setItem("dashboardKey", keyInput)
    setKeyInput("")
    setNeedKey(false)
    setNotice(null)
    if (dirty) void save()
  }

  // Phones: the reorder / hide list folds away above the editor
  const [listOpen, setListOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLHeadingElement>(null)
  const [scrollToEditor, setScrollToEditor] = useState(0)
  const smooth = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth")
  const openList = () => {
    setListOpen(true)
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: smooth(), block: "start" }))
  }
  const openEditor = (id: string) => {
    setSelectedId(id)
    setQuery("")
    setListOpen(false)
    setScrollToEditor((n) => n + 1)
  }
  useEffect(() => {
    if (!scrollToEditor || !editorRef.current) return
    editorRef.current.scrollIntoView({ behavior: smooth(), block: "start" })
    editorRef.current.focus({ preventScroll: true })
  }, [scrollToEditor])

  const selected = SECTION_BY_ID.get(selectedId) ?? HERO_SECTION
  const sectionEdited = (section: SiteSection) => section.configKeys.some((key) => key in drafts)
  const hiddenPartCount = (id: string) => (SECTION_PARTS[id] ?? []).filter((p) => hiddenParts.includes(p.id)).length
  const saveLabel = saving ? "Saving…" : dirty ? "Save changes" : "Saved"
  const saveDisabled = !dirty || saving || !configured

  return (
    <div className="space-y-3 pb-24 sm:space-y-5 lg:pb-0">
      <div className="flex items-center justify-between gap-3 sm:items-end">
        <div className="min-w-0">
          <p className={`${cinzel.className} hidden text-[10px] font-semibold uppercase tracking-[0.24em] text-dash-faint sm:block`}>
            Invitation page
          </p>
          <h1 className="text-xl font-bold text-dash-ink sm:mt-0.5 sm:text-3xl">Site Content</h1>
          <p className="mt-1 hidden text-sm text-dash-muted sm:block">
            Reorder, hide or show sections, edit their wording and upload images.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-dash-border bg-white px-2.5 py-1.5 text-sm text-dash-ink hover:bg-dash-bg sm:px-3 sm:py-2"
          >
            <ExternalLink className="h-4 w-4" /> View site
          </a>
          <button
            type="button"
            onClick={save}
            disabled={saveDisabled}
            className="hidden items-center gap-1.5 rounded-lg bg-dash-primary px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50 lg:inline-flex"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saveLabel}
          </button>
        </div>
      </div>

      <QuickGuide />

      {!configured && !loading && (
        <div className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:p-4">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Saving isn&apos;t set up yet. Deploy <code>google-apps-script/site-content.js</code> as a web app and paste
            its URL into <code>googleAPI.siteContent</code> in <code>content/site.ts</code>.
          </p>
        </div>
      )}

      {needKey && (
        <PasswordPrompt value={keyInput} onChange={setKeyInput} onSubmit={submitKey} actionLabel={dirty ? "Save" : "Continue"} />
      )}

      {notice && (
        <div
          role="status"
          className={cn(
            "flex gap-2 rounded-xl border p-3 text-sm",
            notice.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800",
          )}
        >
          {notice.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      {loading || liveLoading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-dash-border bg-white p-6 text-sm text-dash-muted">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading site content…
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          {/* Section order */}
          <div
            ref={listRef}
            className="h-fit scroll-mt-20 rounded-2xl border border-dash-border bg-white p-2 shadow-sm sm:p-3 lg:sticky lg:top-4 lg:scroll-mt-4"
          >
            <button
              type="button"
              onClick={() => setListOpen((open) => !open)}
              aria-expanded={listOpen}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left lg:pointer-events-none lg:pb-2 lg:pt-0"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-dash-muted">
                <span className="lg:hidden">Reorder &amp; hide sections</span>
                <span className="hidden lg:inline">Sections</span>
              </span>
              <span className="flex items-center gap-1.5 text-xs text-dash-faint lg:hidden">
                {hidden.length > 0 && `${hidden.length} hidden`}
                <ChevronDown className={cn("h-4 w-4 transition-transform", listOpen && "rotate-180")} />
              </span>
            </button>
            <ol className={cn("space-y-0.5 pt-1 lg:block lg:pt-0", listOpen ? "block" : "hidden")}>
              {[HERO_SECTION.id, ...order, FOOTER_SECTION.id].map((id) => {
                const section = SECTION_BY_ID.get(id)
                if (!section) return null
                const pinned = id === HERO_SECTION.id || id === FOOTER_SECTION.id
                const index = order.indexOf(id)
                return (
                  <SectionRow
                    key={id}
                    section={section}
                    pinned={pinned}
                    position={pinned ? undefined : index + 1}
                    selected={selectedId === id}
                    edited={sectionEdited(section)}
                    hidden={hidden.includes(id)}
                    hiddenPartCount={hiddenPartCount(id)}
                    onToggleHidden={() => toggleHidden(id)}
                    onSelect={openEditor}
                    onUp={!pinned && index > 0 ? () => move(index, -1) : undefined}
                    onDown={!pinned && index < order.length - 1 ? () => move(index, 1) : undefined}
                  />
                )
              })}
            </ol>
            {/* Settings that aren't on the page itself */}
            <div className={cn("mt-2 border-t border-dash-border pt-2 lg:block", listOpen ? "block" : "hidden")}>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-dash-faint">Settings</p>
              <ol>
                <SectionRow
                  section={LINK_PREVIEW_SECTION}
                  pinned
                  selected={selectedId === LINK_PREVIEW_SECTION.id}
                  edited={sectionEdited(LINK_PREVIEW_SECTION)}
                  onSelect={openEditor}
                />
              </ol>
            </div>
            <p className="hidden px-2 pt-2 text-[11px] leading-snug text-dash-faint lg:block">
              Use the arrows to move a section and the eye to hide it. Hero and footer stay in place.
            </p>
          </div>

          {/* Section editor */}
          <div className="min-w-0 rounded-2xl border border-dash-border bg-white p-3 shadow-sm sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-2 border-b border-dash-border pb-3 sm:mb-4">
              <div className="min-w-0 flex-1">
                <h2 ref={editorRef} tabIndex={-1} className="scroll-mt-24 focus:outline-none lg:scroll-mt-4">
                  {/* Phones: switch section right here */}
                  <div className="flex items-center gap-2 lg:hidden">
                    <SectionPicker
                      sections={[HERO_SECTION.id, ...order, FOOTER_SECTION.id, LINK_PREVIEW_SECTION.id]
                        .map((id) => SECTION_BY_ID.get(id))
                        .filter((section): section is SiteSection => Boolean(section))}
                      selectedId={selected.id}
                      hidden={hidden}
                      isEdited={sectionEdited}
                      onSelect={openEditor}
                    />
                    <button
                      type="button"
                      onClick={openList}
                      aria-label="Reorder or hide sections"
                      title="Reorder or hide sections"
                      className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-dash-border px-2.5 text-dash-muted hover:bg-dash-bg"
                    >
                      <ArrowUpDown className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="hidden text-lg font-semibold text-dash-ink lg:block">Editing: {selected.label}</span>
                </h2>
                {selected.note && <p className="mt-1.5 text-xs leading-snug text-dash-muted">{selected.note}</p>}
                {hidden.includes(selected.id) && (
                  <button
                    type="button"
                    onClick={() => toggleHidden(selected.id)}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-800 hover:bg-amber-100"
                  >
                    <EyeOff className="h-3 w-3" /> This section is hidden — tap to show it
                  </button>
                )}
              </div>
              {selected.configKeys.length > 0 && (
                <div className="flex shrink-0 items-center gap-1.5">
                  {sectionEdited(selected) && (
                    <button
                      type="button"
                      onClick={() => discardSection(selected)}
                      title="Undo unsaved changes in this section"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-dash-border px-2.5 text-xs text-dash-ink hover:bg-dash-bg lg:min-h-0 lg:px-3 lg:py-1.5"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Undo changes</span>
                      <span className="sr-only sm:hidden">Undo changes</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => resetSection(selected)}
                    title="Reset to original"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-dash-border px-2.5 text-xs text-dash-muted hover:bg-dash-bg lg:min-h-0 lg:px-3 lg:py-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset to original</span>
                    <span className="sr-only sm:hidden">Reset to original</span>
                  </button>
                </div>
              )}
            </div>

            <PartsPicker parts={SECTION_PARTS[selected.id] ?? []} hiddenParts={hiddenParts} onToggle={togglePart} />

            {selected.id in SECTION_SELECTORS && (
              <TextStylePanel
                key={selected.id}
                value={textStyles[selected.id]}
                onChange={(style) => setTextStyles((prev) => ({ ...prev, [selected.id]: style }))}
              />
            )}

            {selected.id === LINK_PREVIEW_SECTION.id ? (
              <LinkPreviewPanel
                value={valueFor("linkPreview") ?? {}}
                onChange={(next) => setDrafts((prev) => ({ ...prev, linkPreview: next }))}
              />
            ) : selected.configKeys.length === 0 ? (
              <p className="text-sm text-dash-muted">This section has no separate wording or images to edit.</p>
            ) : (
              <>
                {/* Find a setting + technical settings switch */}
                <div className="mb-4 flex flex-wrap items-center gap-2 sm:mb-5">
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">Find a setting</span>
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dash-faint" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find a setting or text…"
                      className="min-h-10 w-full rounded-lg border border-dash-border bg-white pl-8 pr-2.5 text-sm text-dash-ink focus:border-dash-primary focus:outline-none focus:ring-2 focus:ring-dash-primary/20 lg:min-h-9"
                    />
                  </label>
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-xs text-dash-muted lg:min-h-9">
                    <input
                      type="checkbox"
                      checked={showAdvanced}
                      onChange={(e) => setShowAdvanced(e.target.checked)}
                      className="h-4 w-4 rounded border-dash-border"
                    />
                    Advanced settings
                  </label>
                </div>

                <FieldOptions.Provider value={{ showAdvanced, query: query.trim() }}>
                  <div className="space-y-6 sm:space-y-8">
                    {selected.configKeys.map((key) => {
                      const value = valueFor(key)
                      if (!value) return null
                      return (
                        <section key={key} className="space-y-3">
                          {selected.configKeys.length > 1 && (
                            <h3 className="border-b border-dash-border pb-1.5 text-sm font-semibold uppercase tracking-wide text-dash-muted">
                              {humanize(key)}
                            </h3>
                          )}
                          <ValueEditor
                            name={key}
                            value={value}
                            onChange={(next) => setDrafts((prev) => ({ ...prev, [key]: next as Record<string, unknown> }))}
                            onUpload={uploadImage}
                          />
                        </section>
                      )
                    })}
                  </div>
                </FieldOptions.Provider>
              </>
            )}
          </div>
        </div>
      )}

      {!loading && (
        <MobileSaveBar dirty={dirty} saving={saving} disabled={saveDisabled} label={saveLabel} onSave={save} />
      )}
    </div>
  )
}

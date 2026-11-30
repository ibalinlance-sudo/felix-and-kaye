"use client"

// Pieces of the dashboard's Site content tab (components/dashboard-site-content.tsx):
// section rows, the "hide parts" chips, the quick guide and the phone save bar.

import { useEffect, useState } from "react"
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Lock, Pencil, Save, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SectionPart, SiteSection } from "@/lib/site-sections"

export function SectionRow({
  section,
  position,
  pinned = false,
  selected,
  edited,
  hidden = false,
  hiddenPartCount = 0,
  onToggleHidden,
  onSelect,
  onUp,
  onDown,
}: {
  section: SiteSection
  position?: number
  pinned?: boolean
  selected: boolean
  edited: boolean
  hidden?: boolean
  hiddenPartCount?: number
  onToggleHidden?: () => void
  onSelect: (id: string) => void
  onUp?: () => void
  onDown?: () => void
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-0.5 rounded-lg border px-1.5 py-1 sm:gap-1 sm:px-2 sm:py-1.5",
        selected ? "border-dash-primary bg-dash-bg" : "border-transparent hover:bg-dash-bg/60",
      )}
    >
      <button type="button" onClick={() => onSelect(section.id)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left">
        <span className="w-5 shrink-0 text-center text-xs text-dash-faint">
          {pinned ? <Lock className="mx-auto h-3 w-3" aria-label="Fixed position" /> : position}
        </span>
        <span className="min-w-0">
          <span className={cn("block truncate text-sm", hidden ? "text-dash-faint line-through" : "text-dash-ink")}>
            {section.label}
          </span>
          {hiddenPartCount > 0 && !hidden && (
            <span className="block text-[10px] leading-tight text-amber-700">
              {hiddenPartCount} part{hiddenPartCount > 1 ? "s" : ""} hidden
            </span>
          )}
        </span>
        {edited && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" title="Unsaved changes" />}
      </button>
      <button
        type="button"
        onClick={() => onSelect(section.id)}
        aria-label={`Edit ${section.label}`}
        className={cn(
          "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-medium lg:min-h-0 lg:px-2 lg:py-1",
          selected ? "bg-dash-primary text-white" : "border border-dash-border bg-white text-dash-ink hover:bg-dash-bg",
        )}
      >
        <Pencil className="h-3 w-3" />
        Edit
      </button>
      {!pinned && (
        <>
          <button
            type="button"
            aria-label={hidden ? `Show ${section.label}` : `Hide ${section.label}`}
            aria-pressed={hidden}
            title={hidden ? "Hidden — click to show" : "Shown — click to hide"}
            onClick={onToggleHidden}
            className={cn("rounded-md p-2 hover:bg-white lg:p-1", hidden ? "text-amber-600" : "text-dash-muted")}
          >
            {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            aria-label={`Move ${section.label} up`}
            onClick={onUp}
            disabled={!onUp}
            className="rounded-md p-2 text-dash-muted hover:bg-white disabled:opacity-25 lg:p-1"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Move ${section.label} down`}
            onClick={onDown}
            disabled={!onDown}
            className="rounded-md p-2 text-dash-muted hover:bg-white disabled:opacity-25 lg:p-1"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </li>
  )
}

/** Tap-to-hide chips for the parts of one section */
export function PartsPicker({
  parts,
  hiddenParts,
  onToggle,
}: {
  parts: SectionPart[]
  hiddenParts: string[]
  onToggle: (id: string) => void
}) {
  if (parts.length === 0) return null
  return (
    <div className="mb-4 rounded-xl border border-dash-border bg-dash-bg/40 p-2.5 sm:mb-5 sm:p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-dash-muted">
        Show on the invitation <span className="font-normal normal-case tracking-normal">— tap a part to hide it</span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {parts.map((p) => {
          const off = hiddenParts.includes(p.id)
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onToggle(p.id)}
              aria-pressed={!off}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors lg:min-h-0 lg:py-1.5",
                off
                  ? "border-amber-300 bg-amber-50 text-amber-800 line-through decoration-amber-400"
                  : "border-dash-border bg-white text-dash-ink hover:bg-dash-bg",
              )}
            >
              {off ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {p.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const GUIDE_KEY = "siteContentGuideDismissed"

/** Three-step "how it works", dismissible (remembered on this device) */
export function QuickGuide() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    setShow(localStorage.getItem(GUIDE_KEY) !== "1")
  }, [])
  if (!show) return null
  const dismiss = () => {
    localStorage.setItem(GUIDE_KEY, "1")
    setShow(false)
  }
  const steps = [
    ["Pick a section", "Tap Edit on a section (or choose it from the menu on phones)."],
    ["Change what you like", "Edit text, upload photos, hide parts or whole sections, and move sections up or down."],
    ["Save", "Press Save changes, then reload the invitation to see it live."],
  ]
  return (
    <div className="relative rounded-2xl border border-dash-border bg-white p-3 pr-10 shadow-sm sm:p-4 sm:pr-12">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide this guide"
        className="absolute right-2 top-2 rounded-md p-2 text-dash-faint hover:bg-dash-bg"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="mb-2 text-sm font-semibold text-dash-ink">How it works</p>
      <ol className="grid gap-2 sm:grid-cols-3">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dash-primary text-[11px] font-semibold text-white">
              {i + 1}
            </span>
            <span className="text-xs leading-snug text-dash-muted">
              <span className="block font-medium text-dash-ink">{title}</span>
              {text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Phones: Save stays in reach at the bottom while scrolling long forms */
export function MobileSaveBar({
  dirty,
  saving,
  disabled,
  label,
  onSave,
}: {
  dirty: boolean
  saving: boolean
  disabled: boolean
  label: string
  onSave: () => void
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-dash-border bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/6%)] backdrop-blur lg:hidden">
      <span className={cn("text-xs", dirty ? "font-medium text-amber-700" : "text-dash-muted")}>
        {dirty ? "You have unsaved changes" : "All changes saved"}
      </span>
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-dash-primary px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {label}
      </button>
    </div>
  )
}

/** Shown when the server rejects the stored dashboard password */
export function PasswordPrompt({
  value,
  onChange,
  onSubmit,
  actionLabel,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
  actionLabel: string
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
    >
      <Lock className="h-4 w-4 shrink-0" />
      <span>Enter the dashboard password to save:</span>
      <input
        type="password"
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm text-dash-ink focus:outline-none focus:ring-2 focus:ring-amber-300 sm:w-40 sm:flex-none"
        aria-label="Dashboard password"
      />
      <button type="submit" className="rounded-lg bg-dash-primary px-3 py-1 text-sm font-medium text-white">
        {actionLabel}
      </button>
    </form>
  )
}

/** Phones: choose the section to edit from a menu */
export function SectionPicker({
  sections,
  selectedId,
  hidden,
  isEdited,
  onSelect,
}: {
  sections: SiteSection[]
  selectedId: string
  hidden: string[]
  isEdited: (section: SiteSection) => boolean
  onSelect: (id: string) => void
}) {
  return (
    <select
      aria-label="Section to edit"
      value={selectedId}
      onChange={(e) => onSelect(e.target.value)}
      className="min-h-10 w-full min-w-0 rounded-lg border border-dash-border bg-dash-bg/50 px-2.5 text-base font-semibold text-dash-ink focus:border-dash-primary focus:outline-none"
    >
      {sections.map((section) => (
        <option key={section.id} value={section.id}>
          {section.id === "linkPreview" ? "⚙ " : ""}
          {section.label}
          {hidden.includes(section.id) ? " (hidden)" : ""}
          {isEdited(section) ? " •" : ""}
        </option>
      ))}
    </select>
  )
}

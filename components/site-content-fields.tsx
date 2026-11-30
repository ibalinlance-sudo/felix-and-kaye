"use client"

import { createContext, useContext, useRef, useState } from "react"
import { ArrowDown, ArrowUp, ImageUp, Loader2, Plus, Trash2 } from "lucide-react"
import { isPlainObject } from "@/lib/site-content"
import { siteConfig as defaultSiteConfig } from "@/content/site"

// Builds an editing form from a section's settings in content/site.ts: text → inputs,
// image paths → preview + upload, true/false → checkbox, lists → add / remove / reorder.

export type UploadImage = (file: File) => Promise<string>

/** Editor-wide options: show technical settings, and a search over the section's fields */
export const FieldOptions = createContext<{ showAdvanced: boolean; query: string }>({
  showAdvanced: false,
  query: "",
})

// Technical settings (decoration sets, layout codes, ids, CSS values) — hidden unless
// "Show advanced settings" is on
const ADVANCED_KEY = /^(decos|cardDecos|cornerDecos|variant|layout|id|ids|.*Style|.*Class(Name)?)$/

function isAdvanced(key: string, value: unknown) {
  if (ADVANCED_KEY.test(key)) return true
  return typeof value === "string" && /(rgb\(|rgba\(|var\(--|linear-gradient|color-mix)/.test(value)
}

function matchesQuery(key: string, value: unknown, query: string) {
  if (!query) return true
  const q = query.toLowerCase()
  if (humanize(key).toLowerCase().includes(q)) return true
  try {
    return JSON.stringify(value).toLowerCase().includes(q)
  } catch {
    return false
  }
}

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i
const IMAGE_KEY = /(image|img|photo|picture|src|deco|corner|ornament|thumbnail|background|monogram|icon|vine|flower|seal|cover|poster|portrait)/i
const LONG_KEY = /(description|message|paragraph|story|answer|body|content|note|intro|text|caption|quote)/i

function isImageField(key: string, value: string) {
  if (/^https:\/\/lh3\.googleusercontent\.com\//.test(value)) return true
  if (IMAGE_EXT.test(value)) return true
  return value === "" && IMAGE_KEY.test(key) && !/(color|colour|alt|label|text|title)/i.test(key)
}

// Plainer names for settings whose key isn't self-explanatory
const LABELS: Record<string, string> = {
  location: "Venue name",
  venue: "Address",
  map: "Google Maps link",
  image: "Photos",
  images: "Photos",
  guestsTime: "Guest arrival time",
  entourageTime: "Entourage call time",
  time: "Time",
  day: "Day of the week",
  hex: "Color",
  decos: "Decorations",
  showFrame: "Show border frame",
  verseCitation: "Verse reference",
  sectionLabel: "Label above the venue name",
  showArrival: "Show arrival time",
  showDate: "Show date",
  showReceptionTime: "Show reception time",
  highlight: "Highlighted line",
}

/** "brideNickname" → "Bride nickname" */
export function humanize(key: string) {
  if (LABELS[key]) return LABELS[key]
  const spaced = key.replace(/[_-]+/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** List item shapes found anywhere in content/site.ts, by key — so an empty list (e.g. a group
 *  with no "roles" yet) still adds properly shaped items */
const LIST_TEMPLATES: Record<string, unknown> = {}
;(function collect(value: unknown) {
  if (Array.isArray(value)) {
    value.forEach(collect)
    return
  }
  if (!isPlainObject(value)) return
  for (const [key, child] of Object.entries(value)) {
    if (Array.isArray(child) && child.length > 0 && !(key in LIST_TEMPLATES)) {
      LIST_TEMPLATES[key] = child.find((item) => item != null)
    }
    collect(child)
  }
})(defaultSiteConfig)

/** New list item shaped like the existing ones, with the text emptied */
function blankLike(sample: unknown): unknown {
  if (typeof sample === "string") return ""
  if (typeof sample === "number") return 0
  if (typeof sample === "boolean") return false
  if (Array.isArray(sample)) return []
  if (isPlainObject(sample)) {
    return Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, blankLike(v)]))
  }
  return ""
}

const inputClass =
  "w-full rounded-lg border border-dash-border bg-white px-2.5 py-1.5 text-sm text-dash-ink shadow-sm focus:border-dash-primary focus:outline-none focus:ring-2 focus:ring-dash-primary/20"

function ImageField({
  label,
  value,
  onChange,
  onUpload,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  onUpload: UploadImage
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      onChange(await onUpload(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  return (
    <div className="flex gap-3">
      <div className="flex h-16 w-16 shrink-0 sm:h-20 sm:w-20 items-center justify-center overflow-hidden rounded-lg border border-dash-border bg-dash-bg">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={encodeURI(value)} alt={label} className="h-full w-full object-contain" />
        ) : (
          <span className="text-[10px] text-gray-400">No image</span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <input
          className={inputClass}
          value={value}
          placeholder="/path/in/public.webp or an uploaded image link"
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-dash-border bg-white px-3 text-xs font-medium text-dash-ink hover:bg-dash-bg disabled:opacity-60 lg:min-h-0 lg:py-1.5"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageUp className="h-3.5 w-3.5" />}
            {busy ? "Uploading…" : "Upload image"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-xs text-gray-500 underline-offset-2 hover:underline"
            >
              Clear
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  )
}

function ListField({
  name,
  value,
  onChange,
  onUpload,
  depth,
}: {
  name: string
  value: unknown[]
  onChange: (value: unknown[]) => void
  onUpload: UploadImage
  depth: number
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }
  const itemLabel = humanize(name).replace(/s$/, "")

  return (
    <div className="space-y-1.5">
      {value.map((item, index) => (
        <div key={index} className="rounded-lg border border-dash-border bg-dash-bg/40 p-2.5 sm:p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-dash-muted">
              {itemLabel} {index + 1}
            </span>
            <div className="flex items-center gap-1">
              <IconButton label="Move up" onClick={() => move(index, index - 1)} disabled={index === 0}>
                <ArrowUp className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton label="Move down" onClick={() => move(index, index + 1)} disabled={index === value.length - 1}>
                <ArrowDown className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton label="Remove" onClick={() => onChange(value.filter((_, i) => i !== index))}>
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </IconButton>
            </div>
          </div>
          <ValueEditor
            name={name}
            value={item}
            onChange={(next) => onChange(value.map((v, i) => (i === index ? next : v)))}
            onUpload={onUpload}
            depth={depth + 1}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, blankLike(value[value.length - 1] ?? LIST_TEMPLATES[name] ?? "")])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-dash-border px-3 py-1.5 text-xs font-medium text-dash-muted hover:bg-dash-bg"
      >
        <Plus className="h-3.5 w-3.5" /> Add {itemLabel.toLowerCase() || "item"}
      </button>
    </div>
  )
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-md p-2 text-dash-muted hover:bg-white disabled:opacity-30 lg:p-1.5"
    >
      {children}
    </button>
  )
}

/** Editor for one value; recurses into objects and lists */
export function ValueEditor({
  name,
  value,
  onChange,
  onUpload,
  depth = 0,
}: {
  name: string
  value: unknown
  onChange: (value: unknown) => void
  onUpload: UploadImage
  depth?: number
}) {
  const label = humanize(name)
  const { showAdvanced, query } = useContext(FieldOptions)

  if (typeof value === "boolean") {
    return (
      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-dash-ink">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-dash-border accent-[var(--color-dash-primary,#335377)]"
        />
        {value ? "On" : "Off"}
      </label>
    )
  }

  if (typeof value === "number") {
    return (
      <input
        type="number"
        step="any"
        className={inputClass}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
      />
    )
  }

  if (typeof value === "string") {
    if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value.trim()) || (name === "hex" && value === "")) {
      return <ColorField value={value} onChange={onChange} />
    }
    if (isImageField(name, value)) {
      return <ImageField label={label} value={value} onChange={onChange} onUpload={onUpload} />
    }
    const long = value.length > 70 || value.includes("\n") || LONG_KEY.test(name)
    return long ? (
      <textarea
        className={`${inputClass} min-h-[5rem]`}
        rows={Math.min(8, Math.max(3, Math.ceil(value.length / 70)))}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : (
      <input className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />
    )
  }

  if (Array.isArray(value)) {
    return <ListField name={name} value={value} onChange={onChange} onUpload={onUpload} depth={depth} />
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value).filter(
      ([key, child]) => (showAdvanced || !isAdvanced(key, child)) && (depth > 0 || matchesQuery(key, child, query)),
    )
    if (entries.length === 0) {
      return (
        <p className="text-xs text-dash-muted">
          {depth === 0 && query ? `No settings match “${query}”.` : "Nothing to edit here."}
        </p>
      )
    }
    return (
      <div className={depth > 0 ? "space-y-3 border-l-2 border-dash-border pl-2.5 sm:pl-3" : "space-y-3.5 sm:space-y-4"}>
        {entries.map(([key, child]) => (
          <FieldRow key={key} name={key} depth={depth} group={isPlainObject(child) || Array.isArray(child)}>
            <ValueEditor
              name={key}
              value={child}
              onChange={(next) => onChange({ ...value, [key]: next })}
              onUpload={onUpload}
              depth={depth + 1}
            />
          </FieldRow>
        ))}
      </div>
    )
  }

  // null / unknown shapes: edit as text
  return <input className={inputClass} value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value)} />
}

function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  // <input type="color"> needs #rrggbb
  const full = /^#[0-9a-f]{3}$/i.test(value)
    ? `#${value.slice(1).split("").map((c) => c + c).join("")}`
    : /^#[0-9a-f]{6}$/i.test(value)
      ? value
      : "#000000"
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={full}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-dash-border bg-white p-0.5"
        aria-label="Pick a color"
      />
      <input className={inputClass} value={value} placeholder="#RRGGBB" onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

/** One setting; lists and groups below the top level fold away so long sections stay manageable */
function FieldRow({
  name,
  depth,
  group = false,
  children,
}: {
  name: string
  depth: number
  group?: boolean
  children: React.ReactNode
}) {
  if (group && depth > 0) {
    return (
      <details className="group rounded-lg border border-dash-border/70 bg-white">
        <summary className="cursor-pointer select-none px-3 py-2.5 text-sm font-medium sm:py-2 sm:text-xs text-dash-ink marker:text-dash-faint">
          {humanize(name)}
        </summary>
        <div className="px-2.5 pb-2.5 pt-1 sm:px-3 sm:pb-3">{children}</div>
      </details>
    )
  }
  return (
    <div className="space-y-1">
      <p className={`font-medium text-dash-ink ${depth === 0 ? "text-[13px]" : "text-xs"}`}>{humanize(name)}</p>
      {children}
    </div>
  )
}

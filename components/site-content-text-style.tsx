"use client"

// Dashboard → Site content → "Text style" for one section: font, style, size and colour for its
// headings and its body text (lib/site-text-styles.ts applies them on the invitation).

import { RotateCcw, Type } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  EMPTY_SECTION_TEXT_STYLE,
  FONT_OPTIONS,
  SIZE_MAX,
  SIZE_MIN,
  type SectionTextStyle,
  type TextStyle,
  isDefaultTextStyle,
} from "@/lib/site-text-styles"

const selectClass =
  "min-h-10 w-full rounded-lg border border-dash-border bg-white px-2.5 text-sm text-dash-ink focus:border-dash-primary focus:outline-none lg:min-h-9"

function StyleColumn({
  title,
  sample,
  style,
  onChange,
}: {
  title: string
  sample: string
  style: TextStyle
  onChange: (style: TextStyle) => void
}) {
  const font = FONT_OPTIONS.find((f) => f.id === style.font)
  const set = (patch: Partial<TextStyle>) => onChange({ ...style, ...patch })

  return (
    <div className="min-w-0 space-y-2.5 rounded-lg border border-dash-border bg-white p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-dash-muted">{title}</p>
        {!isDefaultTextStyle(style) && (
          <button
            type="button"
            onClick={() => onChange({ font: "", fontStyle: "", size: 100, color: "" })}
            className="text-[11px] text-dash-muted underline-offset-2 hover:underline"
          >
            Use original
          </button>
        )}
      </div>

      {/* Live preview of the choices */}
      <p
        className="truncate rounded-md bg-dash-bg/60 px-2 py-1.5 text-dash-ink"
        style={{
          fontFamily: font?.family,
          fontStyle: style.fontStyle || undefined,
          color: style.color || undefined,
          fontSize: `${(style.size / 100) * 1.05}rem`,
        }}
      >
        {sample}
      </p>

      <label className="block space-y-1">
        <span className="text-xs text-dash-ink">Font</span>
        <select className={selectClass} value={style.font} onChange={(e) => set({ font: e.target.value })}>
          <option value="">Original font</option>
          {FONT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-xs text-dash-ink">Style</span>
          <select
            className={selectClass}
            value={style.fontStyle}
            onChange={(e) => set({ fontStyle: e.target.value as TextStyle["fontStyle"] })}
          >
            <option value="">Original</option>
            <option value="normal">Upright</option>
            <option value="italic">Italic</option>
          </select>
        </label>
        <div className="space-y-1">
          <span className="block text-xs text-dash-ink">Color</span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={style.color || "#4D5C73"}
              onChange={(e) => set({ color: e.target.value.toUpperCase() })}
              aria-label={`${title} color`}
              className={cn(
                "h-10 w-12 shrink-0 cursor-pointer rounded-md border border-dash-border bg-white p-0.5 lg:h-9",
                !style.color && "opacity-50",
              )}
            />
            {style.color ? (
              <button type="button" onClick={() => set({ color: "" })} className="text-[11px] text-dash-muted hover:underline">
                Original
              </button>
            ) : (
              <span className="text-[11px] text-dash-faint">Original</span>
            )}
          </div>
        </div>
      </div>

      <label className="block space-y-1">
        <span className="flex items-center justify-between text-xs text-dash-ink">
          Size <span className="tabular-nums text-dash-muted">{style.size}%</span>
        </span>
        <input
          type="range"
          min={SIZE_MIN}
          max={SIZE_MAX}
          step={5}
          value={style.size}
          onChange={(e) => set({ size: Number(e.target.value) })}
          className="w-full accent-[var(--color-dash-primary,#335377)]"
        />
      </label>
    </div>
  )
}

/** Folded by default to keep the editor compact; opens with a summary of what's changed */
export function TextStylePanel({
  value,
  onChange,
}: {
  value: SectionTextStyle | undefined
  onChange: (value: SectionTextStyle) => void
}) {
  const style = value ?? EMPTY_SECTION_TEXT_STYLE
  const changed = !isDefaultTextStyle(style.heading) || !isDefaultTextStyle(style.body)

  return (
    <details className="group mb-4 rounded-xl border border-dash-border bg-dash-bg/40 sm:mb-5">
      <summary className="flex min-h-10 cursor-pointer select-none items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-dash-muted marker:text-dash-faint">
        <Type className="h-3.5 w-3.5" />
        Text style
        <span className="font-normal normal-case tracking-normal">— font, size and color</span>
        {changed && <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] normal-case tracking-normal text-amber-800">Customized</span>}
      </summary>
      <div className="space-y-2 px-2.5 pb-3 sm:px-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <StyleColumn
            title="Headings"
            sample="Our Celebration"
            style={style.heading}
            onChange={(heading) => onChange({ ...style, heading })}
          />
          <StyleColumn
            title="Body text"
            sample="We can't wait to celebrate with you."
            style={style.body}
            onChange={(body) => onChange({ ...style, body })}
          />
        </div>
        {changed && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_SECTION_TEXT_STYLE)}
            className="inline-flex items-center gap-1.5 text-xs text-dash-muted hover:underline"
          >
            <RotateCcw className="h-3 w-3" /> Use the original text style for this section
          </button>
        )}
      </div>
    </details>
  )
}

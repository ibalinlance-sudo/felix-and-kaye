"use client"

// Dashboard → Site content → Link preview: the title, description and image people see when the
// invitation link is shared. Uploads are cropped to the sizes Facebook / Messenger / WhatsApp need.

import { useRef, useState } from "react"
import { ImageUp, Loader2, RotateCcw } from "lucide-react"
import { siteConfig as defaultSiteConfig, canonicalSiteUrl } from "@/content/site"
import { fillPreviewText } from "@/lib/link-preview"
import { uploadLinkPreviewImages } from "@/lib/site-content-upload"

type LinkPreviewValue = typeof defaultSiteConfig.linkPreview

const inputClass =
  "w-full rounded-lg border border-dash-border bg-white px-2.5 py-1.5 text-sm text-dash-ink shadow-sm focus:border-dash-primary focus:outline-none focus:ring-2 focus:ring-dash-primary/20"

export function LinkPreviewPanel({
  value,
  onChange,
}: {
  value: Record<string, unknown>
  onChange: (value: Record<string, unknown>) => void
}) {
  const preview = { ...defaultSiteConfig.linkPreview, ...value } as LinkPreviewValue
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const domain = canonicalSiteUrl.replace(/^https?:\/\//, "").split("/")[0]
  const set = (patch: Partial<LinkPreviewValue>) => onChange({ ...preview, ...patch })

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      set(await uploadLinkPreviewImages(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  const usingDefaultImage =
    preview.image === defaultSiteConfig.linkPreview.image &&
    preview.imageSquare === defaultSiteConfig.linkPreview.imageSquare

  return (
    <div className="space-y-5">
      {/* How it looks when shared (Facebook / Messenger style card) */}
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-dash-muted">Preview when shared</p>
        <div className="mx-auto max-w-md overflow-hidden rounded-xl border border-dash-border bg-white shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={encodeURI(preview.image)} alt="" className="aspect-[1200/630] w-full bg-dash-bg object-cover" />
          <div className="space-y-0.5 border-t border-dash-border bg-[#F0F2F5] px-3 py-2">
            <p className="truncate text-[11px] uppercase text-gray-500">{domain}</p>
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900">{fillPreviewText(preview.title)}</p>
            <p className="line-clamp-1 text-xs text-gray-600">{fillPreviewText(preview.description)}</p>
          </div>
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-[13px] font-medium text-dash-ink">Title</span>
        <input className={inputClass} value={preview.title} onChange={(e) => set({ title: e.target.value })} maxLength={90} />
      </label>

      <label className="block space-y-1">
        <span className="text-[13px] font-medium text-dash-ink">Description</span>
        <textarea
          className={`${inputClass} min-h-[5rem]`}
          rows={3}
          value={preview.description}
          onChange={(e) => set({ description: e.target.value })}
          maxLength={300}
        />
        <span className="block text-[11px] text-dash-muted">
          {"{couple}"}, {"{groom}"}, {"{bride}"}, {"{date}"} and {"{venue}"} are filled in automatically. Keep it short — most
          apps show only the first line or two.
        </span>
      </label>

      <div className="space-y-2">
        <p className="text-[13px] font-medium text-dash-ink">Image</p>
        <div className="flex gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={encodeURI(preview.imageSquare)}
            alt="Square version"
            className="h-16 w-16 shrink-0 rounded-lg border border-dash-border bg-dash-bg object-cover"
          />
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-dash-border bg-white px-3 text-xs font-medium text-dash-ink hover:bg-dash-bg disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageUp className="h-3.5 w-3.5" />}
                {busy ? "Preparing & uploading…" : "Upload new image"}
              </button>
              {!usingDefaultImage && (
                <button
                  type="button"
                  onClick={() =>
                    set({ image: defaultSiteConfig.linkPreview.image, imageSquare: defaultSiteConfig.linkPreview.imageSquare })
                  }
                  className="inline-flex items-center gap-1 text-xs text-dash-muted hover:underline"
                >
                  <RotateCcw className="h-3 w-3" /> Original image
                </button>
              )}
            </div>
            <p className="text-[11px] leading-snug text-dash-muted">
              Use a wide picture (about 2:1) with the important part in the middle. It&apos;s cropped automatically to
              1200×630 for Facebook / Messenger and 600×600 for WhatsApp / Viber, and saved as a small JPG so it always shows.
            </p>
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      <p className="rounded-lg bg-dash-bg/60 p-2.5 text-[11px] leading-snug text-dash-muted">
        After saving, the new preview is live within about 5 minutes. Facebook and Messenger remember old previews — paste
        your link into{" "}
        <a
          href="https://developers.facebook.com/tools/debug/"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-dash-primary underline underline-offset-2"
        >
          Facebook&apos;s Sharing Debugger
        </a>{" "}
        and press &ldquo;Scrape Again&rdquo; to refresh it.
      </p>
    </div>
  )
}

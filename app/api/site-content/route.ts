import { type NextRequest, NextResponse } from "next/server"
import {
  fetchSiteContentOverrides,
  sanitizeOverrides,
  siteContentScriptUrl,
} from "@/lib/site-content"

// Dashboard → Site content: read and save section order + content edits, and upload images.
// Storage is google-apps-script/site-content.js (Sheet for the edits, Drive for the images).

// Same password as the dashboard login (app/dashboard/page.tsx); set DASHBOARD_PASSWORD on Vercel
// to change it without touching the code
const DASHBOARD_PASSWORD = process.env.DASHBOARD_PASSWORD || "2026"
// Optional shared secret — must match SECRET in the Apps Script when that is set
const SCRIPT_SECRET = process.env.SITE_CONTENT_SECRET || ""

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"])
// Vercel caps request bodies at 4.5 MB; base64 adds a third
const MAX_BASE64_LENGTH = 4_200_000

function isAuthorized(request: NextRequest) {
  return request.headers.get("x-dashboard-key") === DASHBOARD_PASSWORD
}

function unauthorized() {
  return NextResponse.json(
    {
      error: "The dashboard password wasn't accepted. Enter it again to save.",
      code: "bad-password",
    },
    { status: 401 },
  )
}

function notConfigured() {
  return NextResponse.json(
    {
      error:
        "Site content storage isn't set up yet. Deploy google-apps-script/site-content.js and paste its URL into googleAPI.siteContent in content/site.ts.",
    },
    { status: 503 },
  )
}

async function postToScript(payload: Record<string, unknown>) {
  const response = await fetch(siteContentScriptUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, secret: SCRIPT_SECRET }),
  })
  const text = await response.text()
  let data: Record<string, unknown>
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`Apps Script returned an unexpected response (status ${response.status}).`)
  }
  if (data.error === "Unauthorized") {
    throw new Error(
      "The Apps Script refused the request: its SECRET doesn't match SITE_CONTENT_SECRET on Vercel (set both to the same value, or both empty).",
    )
  }
  if (!response.ok || data.error) {
    throw new Error(typeof data.error === "string" ? data.error : `Apps Script error (status ${response.status}).`)
  }
  return data
}

// GET: saved overrides (+ whether storage is set up)
export async function GET() {
  const configured = Boolean(siteContentScriptUrl())
  const overrides = configured ? await fetchSiteContentOverrides() : {}
  return NextResponse.json({ configured, overrides }, { headers: { "Cache-Control": "no-store" } })
}

// PUT: save section order + content edits
export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) return unauthorized()
  if (!siteContentScriptUrl()) return notConfigured()

  try {
    const body = await request.json()
    const overrides = sanitizeOverrides(body?.overrides)
    await postToScript({ action: "save", overrides })
    return NextResponse.json({ status: "ok", overrides })
  } catch (error) {
    console.error("Error saving site content:", error)
    const message = error instanceof Error ? error.message : "Failed to save site content"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST: upload an image → { url }
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return unauthorized()
  if (!siteContentScriptUrl()) return notConfigured()

  try {
    const body = await request.json()
    const mimeType = String(body?.mimeType ?? "")
    const data = String(body?.data ?? "")
    const name = String(body?.name ?? "image")
      .replace(/[^\w.\- ]+/g, "")
      .slice(0, 80) || "image"

    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return NextResponse.json({ error: "Only JPEG, PNG, WebP, GIF or AVIF images can be uploaded." }, { status: 400 })
    }
    if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) {
      return NextResponse.json({ error: "The image data is missing or invalid." }, { status: 400 })
    }
    if (data.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ error: "The image is too large (max about 3 MB)." }, { status: 413 })
    }

    const result = await postToScript({ action: "upload", name, mimeType, data })
    if (typeof result.url !== "string") throw new Error("Upload finished without an image link.")
    return NextResponse.json({ status: "ok", url: result.url })
  } catch (error) {
    console.error("Error uploading image:", error)
    const message = error instanceof Error ? error.message : "Failed to upload image"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

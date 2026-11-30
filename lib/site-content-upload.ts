"use client"

// Dashboard → Site content: image uploads and the dashboard password sent with saves.

import type { UploadImage } from "@/components/site-content-fields"

const MAX_IMAGE_SIDE = 2000

/** Fired when /api/site-content rejects the stored dashboard password */
export const KEY_NEEDED_EVENT = "dashboard-key-needed"

export function dashboardKey() {
  return typeof window === "undefined" ? "" : sessionStorage.getItem("dashboardKey") ?? ""
}

function readAsBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => reject(new Error("Couldn't read the image"))
    reader.readAsDataURL(blob)
  })
}

/** Shrinks large photos to WebP (max 2000px) so uploads stay small; keeps GIFs as they are */
async function prepareImage(file: File): Promise<{ blob: Blob; mimeType: string }> {
  if (file.type === "image/gif") return { blob: file, mimeType: file.type }
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86))
    if (webp && webp.type === "image/webp" && (webp.size < file.size || scale < 1)) {
      return { blob: webp, mimeType: "image/webp" }
    }
  } catch {
    // Fall through and upload the original
  }
  return { blob: file, mimeType: file.type }
}

async function uploadBlob(blob: Blob, mimeType: string, name: string) {
  const data = await readAsBase64(blob)
  const response = await fetch("/api/site-content", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-dashboard-key": dashboardKey() },
    body: JSON.stringify({ name, mimeType, data }),
  })
  const result = await response.json().catch(() => ({}))
  if (response.status === 401) window.dispatchEvent(new Event(KEY_NEEDED_EVENT))
  if (!response.ok || !result.url) throw new Error(result.error || "Upload failed")
  return result.url as string
}

const baseName = (file: File) => file.name.replace(/\.[^.]+$/, "")

export const uploadImage: UploadImage = async (file) => {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.")
  const { blob, mimeType } = await prepareImage(file)
  return uploadBlob(blob, mimeType, baseName(file))
}

/** Crops (cover, centred) to exactly width × height and encodes a JPG under ~300 KB */
async function cropToJpeg(file: File, width: number, height: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.max(width / bitmap.width, height / bitmap.height)
  const w = bitmap.width * scale
  const h = bitmap.height * scale
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Couldn't prepare the image")
  ctx.fillStyle = "#FFFFFF" // JPG has no transparency
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h)
  bitmap.close()
  for (const quality of [0.86, 0.78, 0.7, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (blob && (blob.size <= 300 * 1024 || quality === 0.6)) return blob
  }
  throw new Error("Couldn't prepare the image")
}

/** Link preview: one photo → a 1200×630 wide JPG and a 600×600 square JPG, both uploaded */
export async function uploadLinkPreviewImages(file: File): Promise<{ image: string; imageSquare: string }> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.")
  const [wide, square] = await Promise.all([cropToJpeg(file, 1200, 630), cropToJpeg(file, 600, 600)])
  const name = baseName(file)
  const image = await uploadBlob(wide, "image/jpeg", `${name} link preview 1200x630`)
  const imageSquare = await uploadBlob(square, "image/jpeg", `${name} link preview 600x600`)
  return { image, imageSquare }
}

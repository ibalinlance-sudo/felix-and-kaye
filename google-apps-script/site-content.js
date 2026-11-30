/**
 * Site content storage for the dashboard's "Site content" tab.
 *
 *  - Section order + content edits are kept as JSON in the "SiteContent" sheet (column A,
 *    split across rows because one cell holds at most 50,000 characters).
 *  - Uploaded images go to the Drive folder "Wedding Site Uploads", shared as
 *    "anyone with the link can view", and are served from lh3.googleusercontent.com.
 *
 * Setup:
 *  1. Open the wedding Google Sheet → Extensions → Apps Script, add a file, paste this in.
 *  2. (Optional) set SECRET below, and the same value as SITE_CONTENT_SECRET on Vercel.
 *  3. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 *     Approve the Drive + Sheets permissions when asked.
 *  4. Paste the web app URL into googleAPI.siteContent in content/site.ts and redeploy the site.
 */

const SECRET = '' // optional shared secret (must match SITE_CONTENT_SECRET on Vercel)
const SHEET_NAME = 'SiteContent'
const FOLDER_NAME = 'Wedding Site Uploads'
const CHUNK_SIZE = 40000
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

function doGet() {
  return json({ overrides: readOverrides() })
}

function doPost(e) {
  let body
  try {
    body = JSON.parse(e.postData.contents)
  } catch (err) {
    return json({ error: 'Invalid JSON body' })
  }

  if (SECRET && body.secret !== SECRET) return json({ error: 'Unauthorized' })

  try {
    if (body.action === 'save') {
      writeOverrides(body.overrides || {})
      return json({ status: 'ok' })
    }
    if (body.action === 'upload') {
      return json(uploadImage(body))
    }
    return json({ error: 'Unknown action' })
  } catch (err) {
    return json({ error: String(err && err.message ? err.message : err) })
  }
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME)
}

function readOverrides() {
  const sheet = getSheet()
  const lastRow = sheet.getLastRow()
  if (lastRow < 1) return {}
  const text = sheet
    .getRange(1, 1, lastRow, 1)
    .getValues()
    .map(function (row) { return String(row[0] || '') })
    .join('')
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch (err) {
    return {}
  }
}

function writeOverrides(overrides) {
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const text = JSON.stringify(overrides)
    const rows = []
    for (let i = 0; i < text.length; i += CHUNK_SIZE) rows.push([text.slice(i, i + CHUNK_SIZE)])
    if (!rows.length) rows.push([''])
    const sheet = getSheet()
    sheet.clear()
    // Plain text, so Sheets never reformats the JSON
    sheet.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows)
  } finally {
    lock.releaseLock()
  }
}

function getUploadFolder() {
  const folders = DriveApp.getFoldersByName(FOLDER_NAME)
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME)
}

function uploadImage(body) {
  const mimeType = String(body.mimeType || '')
  if (ALLOWED_TYPES.indexOf(mimeType) === -1) return { error: 'Unsupported image type' }
  if (!body.data) return { error: 'No image data' }

  const name = String(body.name || 'image').slice(0, 80)
  const bytes = Utilities.base64Decode(body.data)
  const blob = Utilities.newBlob(bytes, mimeType, new Date().toISOString().slice(0, 10) + ' ' + name)
  const file = getUploadFolder().createFile(blob)
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW)

  const id = file.getId()
  return { status: 'ok', id: id, url: 'https://lh3.googleusercontent.com/d/' + id }
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)
}

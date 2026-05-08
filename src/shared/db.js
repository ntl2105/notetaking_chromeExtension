import { getDomain, normalizeUrl, nowIso } from "./normalize.js"

const DB_NAME = "local-highlight-notes"
const DB_VERSION = 1

let dbPromise

export function openDb() {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result

      const pages = db.createObjectStore("pages", { keyPath: "id" })
      pages.createIndex("normalizedUrl", "normalizedUrl", { unique: true })
      pages.createIndex("domain", "domain", { unique: false })
      pages.createIndex("title", "title", { unique: false })
      pages.createIndex("updatedAt", "updatedAt", { unique: false })

      const highlights = db.createObjectStore("highlights", { keyPath: "id" })
      highlights.createIndex("pageId", "pageId", { unique: false })
      highlights.createIndex("createdAt", "createdAt", { unique: false })
      highlights.createIndex("updatedAt", "updatedAt", { unique: false })
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return dbPromise
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function getPageByNormalizedUrl(normalizedUrl) {
  const db = await openDb()
  const tx = db.transaction("pages", "readonly")
  const index = tx.objectStore("pages").index("normalizedUrl")
  return requestToPromise(index.get(normalizedUrl))
}

export async function getPage(pageId) {
  const db = await openDb()
  const tx = db.transaction("pages", "readonly")
  return requestToPromise(tx.objectStore("pages").get(pageId))
}

export async function getOrCreatePage(tabInfo) {
  const normalizedUrl = normalizeUrl(tabInfo.url)
  const existing = await getPageByNormalizedUrl(normalizedUrl)
  const detectedTitle = tabInfo.title || normalizedUrl
  const timestamp = nowIso()

  if (existing) {
    const page = {
      ...existing,
      url: tabInfo.url,
      detectedTitle,
      title: existing.titleEditedByUser ? existing.title : detectedTitle,
      updatedAt: timestamp
    }
    const db = await openDb()
    const tx = db.transaction("pages", "readwrite")
    tx.objectStore("pages").put(page)
    await txDone(tx)
    return page
  }

  const page = {
    id: crypto.randomUUID(),
    url: tabInfo.url,
    normalizedUrl,
    domain: getDomain(tabInfo.url),
    detectedTitle,
    title: detectedTitle,
    titleEditedByUser: false,
    author: "",
    sourceName: "",
    publishedAt: "",
    createdAt: timestamp,
    updatedAt: timestamp
  }

  await savePage(page)
  return page
}

export async function savePage(page) {
  const db = await openDb()
  const timestamp = nowIso()
  const normalizedUrl = normalizeUrl(page.url)
  const current = await getPageByNormalizedUrl(normalizedUrl)
  const originalTitle = current?.title ?? page.detectedTitle ?? page.title
  const titleEditedByUser =
    page.titleEditedByUser || Boolean(current?.titleEditedByUser) || page.title !== originalTitle

  const savedPage = {
    ...current,
    ...page,
    normalizedUrl,
    domain: getDomain(page.url),
    title: page.title?.trim() || page.detectedTitle || page.url,
    titleEditedByUser,
    updatedAt: timestamp,
    createdAt: current?.createdAt || page.createdAt || timestamp
  }

  const tx = db.transaction("pages", "readwrite")
  tx.objectStore("pages").put(savedPage)
  await txDone(tx)
  return savedPage
}

export async function createHighlight(input) {
  const db = await openDb()
  const timestamp = nowIso()
  const highlight = {
    id: crypto.randomUUID(),
    pageId: input.pageId,
    selectedText: input.selectedText.trim(),
    note: input.note?.trim() || "",
    tags: parseTags(input.tags),
    createdAt: timestamp,
    updatedAt: timestamp
  }

  const tx = db.transaction("highlights", "readwrite")
  tx.objectStore("highlights").put(highlight)
  await txDone(tx)
  return highlight
}

export async function updateHighlight(highlight) {
  const db = await openDb()
  const updated = {
    ...highlight,
    selectedText: highlight.selectedText.trim(),
    note: highlight.note?.trim() || "",
    tags: parseTags(highlight.tags),
    updatedAt: nowIso()
  }
  const tx = db.transaction("highlights", "readwrite")
  tx.objectStore("highlights").put(updated)
  await txDone(tx)
  return updated
}

export async function deleteHighlight(highlightId) {
  const db = await openDb()
  const tx = db.transaction("highlights", "readwrite")
  tx.objectStore("highlights").delete(highlightId)
  await txDone(tx)
}

export async function getHighlightsForPage(pageId) {
  const db = await openDb()
  const tx = db.transaction("highlights", "readonly")
  const request = tx.objectStore("highlights").index("pageId").getAll(pageId)
  const highlights = await requestToPromise(request)
  return highlights.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getAllPages() {
  const db = await openDb()
  const tx = db.transaction("pages", "readonly")
  return requestToPromise(tx.objectStore("pages").getAll())
}

export async function getAllHighlights() {
  const db = await openDb()
  const tx = db.transaction("highlights", "readonly")
  return requestToPromise(tx.objectStore("highlights").getAll())
}

export async function getJoinedHighlights() {
  const [pages, highlights] = await Promise.all([getAllPages(), getAllHighlights()])
  const pagesById = new Map(pages.map((page) => [page.id, page]))
  return highlights
    .map((highlight) => ({
      ...highlight,
      page: pagesById.get(highlight.pageId)
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function parseTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((tag) => String(tag).trim()).filter(Boolean)
  }

  return String(tags || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
}

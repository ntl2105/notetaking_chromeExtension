import {
  createHighlight,
  deleteHighlight,
  getHighlightsForPage,
  getOrCreatePage,
  savePage,
  updateHighlight
} from "./shared/db.js"

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-highlight-note",
    title: "Save highlight note",
    contexts: ["selection"]
  })
})

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "save-highlight-note" || !tab?.id) return
  await saveSelectedText(tab, info.selectionText || "")
})

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "save-selected-text") return

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) return

  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => window.getSelection()?.toString() || ""
  })

  await saveSelectedText(tab, result || "")
})

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["src/content/pagePanel.js"]
    })

    await chrome.tabs.sendMessage(tab.id, {
      type: "OPEN_PAGE_PANEL"
    })
  } catch {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") })
  }
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "SAVE_HIGHLIGHT_NOTE") {
    saveHighlightNote(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }))

    return true
  }

  if (message.type === "GET_PAGE_PANEL_DATA") {
    getPagePanelData(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }))

    return true
  }

  if (message.type === "SAVE_PAGE_METADATA") {
    savePage(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }))

    return true
  }

  if (message.type === "UPDATE_HIGHLIGHT_NOTE") {
    updateHighlight(message.payload)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }))

    return true
  }

  if (message.type === "DELETE_HIGHLIGHT_NOTE") {
    deleteHighlight(message.payload.id)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }))

    return true
  }

  if (message.type === "OPEN_DASHBOARD") {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") })
    sendResponse({ ok: true })
    return false
  }

  return false
})

async function openSaveModal(tabId, selectedText) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["src/content/highlightModal.js"]
  })

  await chrome.tabs.sendMessage(tabId, {
    type: "OPEN_HIGHLIGHT_MODAL",
    selectedText
  })
}

async function saveSelectedText(tab, selectedText) {
  if (!selectedText.trim()) return

  await saveHighlightNote({
    url: tab.url,
    detectedTitle: tab.title || tab.url,
    title: tab.title || tab.url,
    author: "",
    sourceName: "",
    selectedText,
    note: "",
    tags: "",
    preservePageMetadata: true
  })

  if (tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: "PAGE_PANEL_REFRESH" }).catch(() => {})
  }
}

async function saveHighlightNote(payload) {
  const page = await getOrCreatePage({
    url: payload.url,
    title: payload.detectedTitle || payload.title || payload.url
  })

  const savedPage = await savePage({
    ...page,
    title: payload.preservePageMetadata ? page.title : payload.title,
    author: payload.preservePageMetadata ? page.author : payload.author,
    sourceName: payload.preservePageMetadata ? page.sourceName : payload.sourceName
  })

  const highlight = await createHighlight({
    pageId: savedPage.id,
    selectedText: payload.selectedText,
    note: payload.note,
    tags: payload.tags
  })

  return { page: savedPage, highlight }
}

async function getPagePanelData(payload) {
  const page = await getOrCreatePage({
    url: payload.url,
    title: payload.title || payload.url
  })
  const highlights = await getHighlightsForPage(page.id)
  return { page, highlights }
}

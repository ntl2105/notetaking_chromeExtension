import { formatDateTime } from "../shared/normalize.js"
import { getHighlightsForPage, getOrCreatePage, savePage } from "../shared/db.js"

let currentPage

const form = document.getElementById("pageForm")
const status = document.getElementById("status")
const highlightsEl = document.getElementById("highlights")

document.getElementById("openDashboard").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") })
})

form.addEventListener("submit", async (event) => {
  event.preventDefault()
  status.textContent = "Saving..."

  currentPage = await savePage({
    ...currentPage,
    title: form.title.value,
    author: form.author.value,
    sourceName: form.sourceName.value,
    publishedAt: form.publishedAt.value
  })

  renderPage(currentPage)
  status.textContent = "Saved."
})

init()

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

  if (!tab?.url || !/^https?:/.test(tab.url)) {
    form.querySelectorAll("input, button[type='submit']").forEach((field) => {
      field.disabled = true
    })
    status.textContent = "Open a webpage to save page details."
    highlightsEl.innerHTML = "<p class=\"empty\">No webpage selected. Dashboard is still available above.</p>"
    return
  }

  currentPage = await getOrCreatePage({
    url: tab.url,
    title: tab.title
  })

  renderPage(currentPage)
  await renderHighlights(currentPage.id)
}

function renderPage(page) {
  form.title.value = page.title || ""
  form.url.value = page.url || ""
  form.author.value = page.author || ""
  form.sourceName.value = page.sourceName || ""
  form.publishedAt.value = page.publishedAt || ""
  document.getElementById("domain").textContent = page.domain || ""
  document.getElementById("updatedAt").textContent = page.updatedAt
    ? `Updated ${formatDateTime(page.updatedAt)}`
    : ""
}

async function renderHighlights(pageId) {
  const highlights = await getHighlightsForPage(pageId)

  if (!highlights.length) {
    highlightsEl.innerHTML = "<p class=\"empty\">No highlights saved for this page yet.</p>"
    return
  }

  highlightsEl.replaceChildren(
    ...highlights.slice(0, 10).map((highlight) => {
      const item = document.createElement("article")
      item.className = "highlight"

      const text = document.createElement("p")
      text.className = "text"
      text.textContent = highlight.selectedText

      const note = document.createElement("p")
      note.className = "note"
      note.textContent = highlight.note || "No note"

      const date = document.createElement("p")
      date.className = "note"
      date.textContent = formatDateTime(highlight.createdAt)

      item.append(text, note, date)
      return item
    })
  )
}

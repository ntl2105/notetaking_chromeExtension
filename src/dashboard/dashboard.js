import { formatDateTime } from "../shared/normalize.js"
import {
  deleteHighlight,
  getJoinedHighlights,
  savePage,
  updateHighlight
} from "../shared/db.js"

let joinedRecords = []

const recordsEl = document.getElementById("records")
const template = document.getElementById("recordTemplate")
const searchEl = document.getElementById("search")
const domainFilter = document.getElementById("domainFilter")
const countEl = document.getElementById("count")

document.getElementById("exportJson").addEventListener("click", () => exportJson(filteredRecords()))
document.getElementById("exportCsv").addEventListener("click", () => exportCsv(filteredRecords()))
searchEl.addEventListener("input", render)
domainFilter.addEventListener("change", render)

await load()

async function load() {
  joinedRecords = await getJoinedHighlights()
  renderDomainOptions()
  render()
}

function renderDomainOptions() {
  const selected = domainFilter.value
  const domains = [...new Set(joinedRecords.map((record) => record.page?.domain).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))

  domainFilter.replaceChildren(
    option("", "All domains"),
    ...domains.map((domain) => option(domain, domain))
  )
  domainFilter.value = selected
}

function render() {
  const records = filteredRecords()
  countEl.textContent = `${records.length} shown / ${joinedRecords.length} saved`

  if (!records.length) {
    recordsEl.innerHTML = "<p class=\"empty\">No highlights match the current filters.</p>"
    return
  }

  recordsEl.replaceChildren(...records.map(renderRecord))
}

function renderRecord(record) {
  const node = template.content.firstElementChild.cloneNode(true)
  const page = record.page || {}

  node.querySelector("[data-field='selectedText']").value = record.selectedText || ""
  node.querySelector("[data-field='note']").value = record.note || ""
  node.querySelector("[data-field='tags']").value = (record.tags || []).join(", ")

  node.querySelector("[data-page-field='title']").value = page.title || ""
  node.querySelector("[data-page-field='url']").value = page.url || ""
  node.querySelector("[data-page-field='author']").value = page.author || ""
  node.querySelector("[data-page-field='sourceName']").value = page.sourceName || ""
  node.querySelector("[data-meta]").textContent = [
    page.domain,
    `Saved ${formatDateTime(record.createdAt)}`,
    record.updatedAt !== record.createdAt ? `Updated ${formatDateTime(record.updatedAt)}` : ""
  ]
    .filter(Boolean)
    .join(" · ")

  node.querySelector("[data-save]").addEventListener("click", async () => {
    const selectedText = node.querySelector("[data-field='selectedText']").value
    const note = node.querySelector("[data-field='note']").value
    const tags = node.querySelector("[data-field='tags']").value

    await updateHighlight({
      ...record,
      selectedText,
      note,
      tags
    })

    if (record.page) {
      await savePage({
        ...record.page,
        title: node.querySelector("[data-page-field='title']").value,
        author: node.querySelector("[data-page-field='author']").value,
        sourceName: node.querySelector("[data-page-field='sourceName']").value
      })
    }

    await load()
  })

  node.querySelector("[data-delete]").addEventListener("click", async () => {
    if (!confirm("Delete this highlight?")) return
    await deleteHighlight(record.id)
    await load()
  })

  return node
}

function filteredRecords() {
  const query = searchEl.value.trim().toLowerCase()
  const domain = domainFilter.value

  return joinedRecords.filter((record) => {
    const page = record.page || {}
    const haystack = [
      record.selectedText,
      record.note,
      (record.tags || []).join(" "),
      page.title,
      page.url,
      page.domain,
      page.author,
      page.sourceName
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()

    return (!query || haystack.includes(query)) && (!domain || page.domain === domain)
  })
}

function option(value, label) {
  const item = document.createElement("option")
  item.value = value
  item.textContent = label
  return item
}

function exportJson(records) {
  download(
    "highlight-notes.json",
    "application/json",
    JSON.stringify(records.map(toExportRow), null, 2)
  )
}

function exportCsv(records) {
  const rows = records.map(toExportRow)
  const headers = [
    "title",
    "url",
    "domain",
    "author",
    "sourceName",
    "selectedText",
    "note",
    "tags",
    "createdAt"
  ]
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(","))
  ].join("\n")

  download("highlight-notes.csv", "text/csv", csv)
}

function toExportRow(record) {
  const page = record.page || {}
  return {
    title: page.title || "",
    url: page.url || "",
    domain: page.domain || "",
    author: page.author || "",
    sourceName: page.sourceName || "",
    selectedText: record.selectedText || "",
    note: record.note || "",
    tags: (record.tags || []).join(", "),
    createdAt: record.createdAt || ""
  }
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll("\"", "\"\"")}"`
}

function download(filename, type, body) {
  const blob = new Blob([body], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

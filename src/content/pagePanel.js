;(() => {
  if (window.__localHighlightNotesPanelLoaded) return
  window.__localHighlightNotesPanelLoaded = true
  let activeRefresh = null

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "OPEN_PAGE_PANEL") {
      renderPanel()
      return
    }

    if (message.type === "PAGE_PANEL_REFRESH") {
      activeRefresh?.()
    }
  })

  async function renderPanel() {
    document.getElementById("lhn-root")?.remove()

    const existing = document.getElementById("lhn-page-panel")
    if (existing) {
      activeRefresh = null
      existing.remove()
      return
    }

    const root = document.createElement("div")
    root.id = "lhn-page-panel"
    root.attachShadow({ mode: "open" })
    root.shadowRoot.innerHTML = `
      <style>
        :host {
          all: initial;
          color-scheme: light;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          pointer-events: none;
        }
        .panel {
          position: fixed;
          top: 72px;
          right: 24px;
          z-index: 2147483647;
          width: min(420px, calc(100vw - 28px));
          max-height: min(740px, calc(100vh - 28px));
          display: grid;
          grid-template-rows: auto auto minmax(210px, 1fr);
          overflow: hidden;
          background: #fbfcfe;
          color: #151922;
          border: 1px solid #ccd3dd;
          border-radius: 8px;
          box-shadow: 0 18px 54px rgba(8, 13, 22, 0.22);
          pointer-events: auto;
        }
        header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 13px;
          border-bottom: 1px solid #e6e9ee;
          cursor: move;
          user-select: none;
          background: linear-gradient(180deg, #ffffff 0%, #f4f6f9 100%);
        }
        h1,
        h2,
        p {
          margin: 0;
          letter-spacing: 0;
        }
        h1 {
          font-size: 14px;
          font-weight: 700;
        }
        h2 {
          font-size: 12px;
          font-weight: 700;
          color: #394456;
        }
        button {
          border: 1px solid #c8ced8;
          border-radius: 6px;
          background: #fff;
          color: #111827;
          cursor: pointer;
          font: 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-weight: 650;
          padding: 7px 9px;
        }
        button:focus-visible,
        input:focus,
        textarea:focus,
        summary:focus-visible {
          outline: 2px solid rgba(31, 111, 235, 0.28);
          outline-offset: 1px;
        }
        button.primary {
          border-color: #1f6feb;
          background: #1f6feb;
          color: #fff;
        }
        button.icon {
          width: 28px;
          height: 28px;
          padding: 0;
          display: grid;
          place-items: center;
        }
        .header-actions {
          display: flex;
          gap: 6px;
        }
        details.page-details {
          border-bottom: 1px solid #e6e9ee;
          background: #fff;
        }
        summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 13px;
          color: #202938;
          cursor: pointer;
          list-style: none;
          font-size: 12px;
          font-weight: 700;
          user-select: none;
        }
        summary::-webkit-details-marker {
          display: none;
        }
        summary::after {
          content: "Show";
          color: #667085;
          font-size: 11px;
          font-weight: 650;
        }
        details[open] summary::after {
          content: "Hide";
        }
        form {
          display: grid;
          gap: 8px;
          padding: 12px 13px;
        }
        label {
          display: grid;
          gap: 5px;
          color: #394456;
          font-size: 11px;
          font-weight: 650;
        }
        input,
        textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #c8ced8;
          border-radius: 6px;
          padding: 7px 8px;
          background: #fff;
          color: #111827;
          font: 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        textarea {
          min-height: 62px;
          resize: vertical;
          line-height: 1.4;
        }
        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .form-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .status,
        .meta,
        .empty {
          color: #667085;
          font-size: 11px;
        }
        .records-wrap {
          display: grid;
          grid-template-rows: auto minmax(0, 1fr);
          min-height: 0;
          padding: 12px 13px;
          background: #fbfcfe;
          gap: 9px;
        }
        .records-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .records {
          display: grid;
          align-content: start;
          gap: 8px;
          overflow: auto;
          min-height: 0;
          padding-right: 2px;
        }
        article {
          display: grid;
          gap: 7px;
          border: 1px solid #dde3ec;
          border-radius: 7px;
          padding: 10px;
          background: #fff;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }
        .text {
          color: #111827;
          font-size: 12.5px;
          line-height: 1.45;
          white-space: pre-wrap;
        }
        .note {
          color: #465366;
          font-size: 12px;
          line-height: 1.4;
          white-space: pre-wrap;
        }
        .record-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .record-actions div {
          display: flex;
          gap: 6px;
        }
        .read-row {
          display: grid;
          gap: 7px;
        }
        .row-head {
          display: flex;
          align-items: start;
          justify-content: space-between;
          gap: 8px;
        }
        .row-buttons {
          display: flex;
          gap: 6px;
          flex-shrink: 0;
        }
        .link-button {
          border: 0;
          background: transparent;
          color: #1f6feb;
          padding: 0;
          font-size: 11px;
        }
        .link-button:hover {
          text-decoration: underline;
        }
        .note-panel {
          display: none;
          border-left: 2px solid #b8c4d6;
          padding-left: 8px;
        }
        .note-panel.open {
          display: grid;
          gap: 7px;
        }
        .note-panel p {
          margin: 0;
        }
        .inline-note {
          display: grid;
          gap: 7px;
          border-left: 2px solid #b8c4d6;
          padding-left: 8px;
        }
        .inline-note-actions {
          display: flex;
          justify-content: flex-end;
          gap: 6px;
        }
        .confirm {
          color: #137333;
          font-size: 11px;
          font-weight: 700;
        }
        .confirm:empty {
          display: none;
        }
        @media (max-width: 520px) {
          .panel {
            top: 14px;
            right: 14px;
          }
          .grid {
            grid-template-columns: 1fr;
          }
        }
      </style>
      <section class="panel" role="dialog" aria-label="Highlight Notes panel">
        <header>
          <h1>Highlight Notes</h1>
          <div class="header-actions">
            <button type="button" data-dashboard>Dashboard</button>
            <button class="icon" type="button" data-close aria-label="Close">×</button>
          </div>
        </header>
        <details class="page-details">
          <summary>Page details</summary>
          <form>
            <label>
              Title
              <input name="title" required>
            </label>
            <label>
              URL
              <input name="url" readonly>
            </label>
            <div class="grid">
              <label>
                Author
                <input name="author">
              </label>
              <label>
                Source
                <input name="sourceName">
              </label>
            </div>
            <label>
              Published date
              <input name="publishedAt" type="date">
            </label>
            <div class="form-footer">
              <span class="status" role="status">Loading...</span>
              <button class="primary" type="submit">Save Page</button>
            </div>
          </form>
        </details>
        <div class="records-wrap">
          <div class="records-head">
            <h2>Current page records</h2>
            <span class="meta" data-count></span>
          </div>
          <div class="records"></div>
        </div>
      </section>
    `

    document.documentElement.append(root)

    const panel = root.shadowRoot.querySelector(".panel")
    const header = root.shadowRoot.querySelector("header")
    const form = root.shadowRoot.querySelector("form")
    const status = root.shadowRoot.querySelector(".status")
    const records = root.shadowRoot.querySelector(".records")
    const count = root.shadowRoot.querySelector("[data-count]")
    let page

    root.shadowRoot.querySelector("[data-close]").addEventListener("click", () => {
      activeRefresh = null
      root.remove()
    })
    root.shadowRoot.querySelector("[data-dashboard]").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "OPEN_DASHBOARD" })
    })

    makeMovable(panel, header)

    form.addEventListener("submit", async (event) => {
      event.preventDefault()
      if (!page) return

      status.textContent = "Saving..."
      const response = await chrome.runtime.sendMessage({
        type: "SAVE_PAGE_METADATA",
        payload: {
          ...page,
          title: form.title.value,
          author: form.author.value,
          sourceName: form.sourceName.value,
          publishedAt: form.publishedAt.value
        }
      })

      if (!response?.ok) {
        status.textContent = response?.error || "Could not save."
        return
      }

      page = response.result
      status.textContent = "Saved."
      await loadPanelData()
    })

    activeRefresh = loadPanelData
    await loadPanelData()

    async function loadPanelData() {
      const response = await chrome.runtime.sendMessage({
        type: "GET_PAGE_PANEL_DATA",
        payload: {
          url: location.href,
          title: document.title || location.href
        }
      })

      if (!response?.ok) {
        status.textContent = response?.error || "Could not load records."
        return
      }

      page = response.result.page
      form.title.value = page.title || ""
      form.url.value = page.url || ""
      form.author.value = page.author || ""
      form.sourceName.value = page.sourceName || ""
      form.publishedAt.value = page.publishedAt || ""
      status.textContent = page.domain || ""

      const highlights = response.result.highlights || []
      count.textContent = `${highlights.length} saved`

      if (!highlights.length) {
        records.innerHTML = "<p class=\"empty\">No highlights saved for this page yet.</p>"
        return
      }

      records.replaceChildren(...highlights.map((highlight) => renderRecord(highlight, loadPanelData)))
    }
  }

  function renderRecord(highlight, refresh) {
    const item = document.createElement("article")
    renderReadState(item, highlight, refresh)
    return item
  }

  function renderReadState(item, highlight, refresh, confirmation = "") {
    item.replaceChildren()

    const wrap = document.createElement("div")
    wrap.className = "read-row"

    const head = document.createElement("div")
    head.className = "row-head"

    const text = document.createElement("p")
    text.className = "text"
    text.textContent = highlight.selectedText || ""

    const rowButtons = document.createElement("div")
    rowButtons.className = "row-buttons"

    const noteButton = document.createElement("button")
    noteButton.type = "button"
    noteButton.className = "link-button"
    noteButton.textContent = highlight.note ? "Note" : "Add note"

    const edit = document.createElement("button")
    edit.type = "button"
    edit.textContent = "Edit"

    const remove = document.createElement("button")
    remove.type = "button"
    remove.className = "icon"
    remove.textContent = "×"
    remove.setAttribute("aria-label", "Delete highlight")

    rowButtons.append(noteButton, edit, remove)
    head.append(text, rowButtons)

    const notePanel = document.createElement("div")
    notePanel.className = "note note-panel"

    const noteText = document.createElement("p")
    noteText.textContent = highlight.note || "No note yet."
    notePanel.append(noteText)

    noteButton.addEventListener("click", () => {
      if (highlight.note) {
        notePanel.classList.toggle("open")
        return
      }

      renderInlineNoteEditor(item, highlight, refresh)
    })

    edit.addEventListener("click", () => {
      renderEditState(item, highlight, refresh)
    })

    remove.addEventListener("click", async () => {
      const response = await chrome.runtime.sendMessage({
        type: "DELETE_HIGHLIGHT_NOTE",
        payload: {
          id: highlight.id
        }
      })

      if (response?.ok) {
        await refresh()
      }
    })

    const footer = document.createElement("div")
    footer.className = "record-actions"

    const time = document.createElement("span")
    time.className = "meta"
    time.textContent = formatDateTime(highlight.createdAt)

    const confirm = document.createElement("span")
    confirm.className = "confirm"
    confirm.textContent = confirmation
    if (confirmation) {
      setTimeout(() => {
        confirm.textContent = ""
      }, 1400)
    }

    footer.append(time, confirm)
    wrap.append(head, notePanel, footer)
    item.append(wrap)
  }

  function renderInlineNoteEditor(item, highlight, refresh) {
    const existing = item.querySelector(".inline-note")
    if (existing) {
      existing.querySelector("textarea")?.focus()
      return
    }

    const editor = document.createElement("div")
    editor.className = "inline-note"

    const field = document.createElement("textarea")
    field.placeholder = "Add a note"
    field.value = highlight.note || ""

    const actions = document.createElement("div")
    actions.className = "inline-note-actions"

    const cancel = document.createElement("button")
    cancel.type = "button"
    cancel.textContent = "Cancel"

    const save = document.createElement("button")
    save.type = "button"
    save.className = "primary"
    save.textContent = "Save note"

    cancel.addEventListener("click", () => editor.remove())
    save.addEventListener("click", async () => {
      save.textContent = "Saving..."
      const response = await chrome.runtime.sendMessage({
        type: "UPDATE_HIGHLIGHT_NOTE",
        payload: {
          ...highlight,
          note: field.value
        }
      })

      if (!response?.ok) {
        save.textContent = "Error"
        return
      }

      renderReadState(item, response.result, refresh, "Saved")
    })

    actions.append(cancel, save)
    editor.append(field, actions)
    item.append(editor)
    field.focus()
  }

  function renderEditState(item, highlight, refresh) {
    item.replaceChildren()

    const textLabel = document.createElement("label")
    textLabel.textContent = "Highlight"

    const text = document.createElement("textarea")
    text.value = highlight.selectedText || ""
    textLabel.append(text)

    const noteLabel = document.createElement("label")
    noteLabel.textContent = "Note"

    const note = document.createElement("textarea")
    note.value = highlight.note || ""
    note.placeholder = "Add a note"
    noteLabel.append(note)

    const tagsLabel = document.createElement("label")
    tagsLabel.textContent = "Tags"

    const tags = document.createElement("input")
    tags.value = (highlight.tags || []).join(", ")
    tags.placeholder = "research, quote"
    tagsLabel.append(tags)

    const actions = document.createElement("div")
    actions.className = "record-actions"

    const time = document.createElement("span")
    time.className = "meta"
    time.textContent = formatDateTime(highlight.createdAt)

    const buttons = document.createElement("div")
    const save = document.createElement("button")
    save.type = "button"
    save.className = "primary"
    save.textContent = "Save"

    const remove = document.createElement("button")
    remove.type = "button"
    remove.className = "icon"
    remove.textContent = "×"
    remove.setAttribute("aria-label", "Delete highlight")

    save.addEventListener("click", async () => {
      save.textContent = "Saving..."
      const response = await chrome.runtime.sendMessage({
        type: "UPDATE_HIGHLIGHT_NOTE",
        payload: {
          ...highlight,
          selectedText: text.value,
          note: note.value,
          tags: tags.value
        }
      })

      if (!response?.ok) {
        save.textContent = "Error"
        return
      }

      renderReadState(item, response.result, refresh, "Saved")
    })

    remove.addEventListener("click", async () => {
      const response = await chrome.runtime.sendMessage({
        type: "DELETE_HIGHLIGHT_NOTE",
        payload: {
          id: highlight.id
        }
      })

      if (response?.ok) {
        await refresh()
      }
    })

    buttons.append(save, remove)
    actions.append(time, buttons)
    item.append(textLabel, noteLabel, tagsLabel, actions)
  }

  function formatDateTime(iso) {
    if (!iso) return ""
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(iso))
  }

  function makeMovable(panel, handle) {
    let startX = 0
    let startY = 0
    let startTop = 0
    let startLeft = 0

    handle.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return
      const rect = panel.getBoundingClientRect()
      startX = event.clientX
      startY = event.clientY
      startTop = rect.top
      startLeft = rect.left
      panel.style.right = "auto"
      handle.setPointerCapture(event.pointerId)
    })

    handle.addEventListener("pointermove", (event) => {
      if (!handle.hasPointerCapture(event.pointerId)) return
      const nextLeft = clamp(startLeft + event.clientX - startX, 8, window.innerWidth - panel.offsetWidth - 8)
      const nextTop = clamp(startTop + event.clientY - startY, 8, window.innerHeight - panel.offsetHeight - 8)
      panel.style.left = `${nextLeft}px`
      panel.style.top = `${nextTop}px`
    })

    handle.addEventListener("pointerup", (event) => {
      if (handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId)
      }
    })
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
  }
})()

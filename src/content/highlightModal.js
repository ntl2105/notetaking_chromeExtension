;(() => {
  if (window.__localHighlightNotesLoaded) return
  window.__localHighlightNotesLoaded = true

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type !== "OPEN_HIGHLIGHT_MODAL") return
    renderModal(message.selectedText || window.getSelection()?.toString() || "")
  })

  function renderModal(selectedText) {
    const previous = document.getElementById("lhn-root")
    previous?.remove()

    const root = document.createElement("div")
    root.id = "lhn-root"
    root.attachShadow({ mode: "open" })

    root.shadowRoot.innerHTML = `
      <style>
        :host {
          all: initial;
          color-scheme: light;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .backdrop {
          position: fixed;
          inset: 0;
          z-index: 2147483647;
          background: rgba(20, 24, 31, 0.28);
          display: grid;
          place-items: center;
          padding: 20px;
        }
        .modal {
          width: min(680px, calc(100vw - 40px));
          max-height: min(760px, calc(100vh - 40px));
          overflow: auto;
          background: #fff;
          color: #181c24;
          border: 1px solid #d7dce4;
          border-radius: 8px;
          box-shadow: 0 18px 54px rgba(8, 13, 22, 0.24);
        }
        header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border-bottom: 1px solid #e7e9ee;
        }
        h1 {
          margin: 0;
          font-size: 15px;
          font-weight: 650;
          letter-spacing: 0;
        }
        form {
          display: grid;
          gap: 12px;
          padding: 16px;
        }
        label {
          display: grid;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: #3d4655;
        }
        input,
        textarea {
          box-sizing: border-box;
          width: 100%;
          border: 1px solid #c9d0da;
          border-radius: 6px;
          padding: 9px 10px;
          font: 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          color: #141821;
          background: #fff;
        }
        textarea {
          min-height: 92px;
          resize: vertical;
          line-height: 1.45;
        }
        .selected {
          min-height: 130px;
        }
        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          padding-top: 4px;
        }
        button {
          border: 1px solid #c9d0da;
          border-radius: 6px;
          background: #fff;
          color: #141821;
          font: 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-weight: 600;
          padding: 8px 11px;
          cursor: pointer;
        }
        button.primary {
          border-color: #1f6feb;
          background: #1f6feb;
          color: #fff;
        }
        button.icon {
          width: 30px;
          height: 30px;
          padding: 0;
          display: grid;
          place-items: center;
        }
        .status {
          min-height: 18px;
          font-size: 12px;
          color: #576174;
        }
        @media (max-width: 620px) {
          .grid {
            grid-template-columns: 1fr;
          }
        }
      </style>
      <div class="backdrop">
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="lhn-title">
          <header>
            <h1 id="lhn-title">Save highlight</h1>
            <button class="icon" type="button" data-close aria-label="Close">×</button>
          </header>
          <form>
            <label>
              Highlighted text
              <textarea class="selected" name="selectedText" required></textarea>
            </label>
            <label>
              Note
              <textarea name="note" placeholder="Optional note"></textarea>
            </label>
            <div class="grid">
              <label>
                Title
                <input name="title" required>
              </label>
              <label>
                Date/time
                <input name="createdAt" readonly>
              </label>
            </div>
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
              Tags
              <input name="tags" placeholder="research, product, quote">
            </label>
            <div class="status" role="status"></div>
            <div class="actions">
              <button type="button" data-close>Cancel</button>
              <button class="primary" type="submit">Save</button>
            </div>
          </form>
        </section>
      </div>
    `

    document.documentElement.append(root)

    const form = root.shadowRoot.querySelector("form")
    const status = root.shadowRoot.querySelector(".status")
    const closeButtons = root.shadowRoot.querySelectorAll("[data-close]")

    form.selectedText.value = selectedText.trim()
    form.url.value = location.href
    form.title.value = document.title || location.href
    form.createdAt.value = new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date())

    closeButtons.forEach((button) => button.addEventListener("click", () => root.remove()))

    form.addEventListener("submit", async (event) => {
      event.preventDefault()
      status.textContent = "Saving..."

      try {
        const response = await chrome.runtime.sendMessage({
          type: "SAVE_HIGHLIGHT_NOTE",
          payload: {
            url: location.href,
            detectedTitle: document.title || location.href,
            title: form.title.value,
            author: form.author.value,
            sourceName: form.sourceName.value,
            selectedText: form.selectedText.value,
            note: form.note.value,
            tags: form.tags.value
          }
        })

        if (!response?.ok) {
          throw new Error(response?.error || "Could not save highlight.")
        }

        status.textContent = "Saved."
        setTimeout(() => root.remove(), 450)
      } catch (error) {
        status.textContent = error?.message || "Could not save highlight."
      }
    })
  }
})()

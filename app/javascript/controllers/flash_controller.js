import { Controller } from "@hotwired/stimulus"

// A note after a message is sent. Good news leaves by itself; problems stay until they are closed.
// The way in and out is in the stylesheet.
export default class extends Controller {
  static values = { dismissAfter: { type: Number, default: 0 } }

  connect() {
    if (this.dismissAfterValue > 0) {
      this.timeout = setTimeout(() => this.close(), this.dismissAfterValue)
    }
    // Never let a note get frozen into Turbo's page cache and reappear on the Back button
    this.beforeCache = () => this.element.remove()
    document.addEventListener("turbo:before-cache", this.beforeCache)
  }

  disconnect() {
    clearTimeout(this.timeout)
    document.removeEventListener("turbo:before-cache", this.beforeCache)
  }

  close() {
    clearTimeout(this.timeout)
    this.element.classList.add("is-leaving")
    setTimeout(() => this.element.remove(), 160)
  }
}

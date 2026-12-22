// Configure your import map in config/importmap.rb. Read more: https://github.com/rails/importmap-rails
import "@hotwired/turbo-rails"
import "controllers"
import { register, initScope, destroyAll } from "animations/registry"
import { init as initCollection } from "collection"
import { init as initContactForm } from "contact_form"
import "light"
import "light/doors"
import "light/relief"
import "light/years"
import "nav"
import "menu"
import "smooth_scroll"
import "local_time"
import { registerInteraction } from "utils/lifecycle"

register("collection", { init: initCollection })
register("contact", { init: initContactForm })

// A working model draws itself: data-figure names its file in figures/
registerInteraction(() => {
  const stops = []
  let gone = false
  document.querySelectorAll("[data-figure]").forEach((figure) => {
    import(`figures/${figure.dataset.figure}`).then(({ draw }) => { if (!gone) stops.push(draw(figure)) })
  })
  return () => { gone = true; stops.forEach((stop) => stop()) }
})

document.addEventListener("turbo:load", () => initScope(document))
document.addEventListener("turbo:before-cache", destroyAll)

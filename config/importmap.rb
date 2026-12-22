# Pin npm packages by running ./bin/importmap
pin "application", preload: true
pin "@hotwired/turbo-rails", to: "turbo.min.js", preload: true
pin "@hotwired/stimulus", to: "stimulus.min.js", preload: true
pin "@hotwired/stimulus-loading", to: "stimulus-loading.js", preload: true

# Pin controllers directory
pin "controllers", to: "controllers/index.js", preload: true
pin_all_from "app/javascript/controllers", under: "controllers"
pin_all_from "app/javascript/animations", under: "animations"

pin_all_from "app/javascript/light", under: "light"

# The working models. Each loads only on a page that shows it
pin_all_from "app/javascript/figures", under: "figures", preload: false

pin "utils/lifecycle", to: "utils/lifecycle.js"

pin "collection", to: "collection.js"
pin "contact_form", to: "contact_form.js"
pin "local_time", to: "local_time.js"
pin "menu", to: "menu.js"
pin "nav", to: "nav.js"
pin "smooth_scroll", to: "smooth_scroll.js"

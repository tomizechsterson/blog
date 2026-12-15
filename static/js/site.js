// Entry point for the site's client-side behavior, loaded as a module from
// templates/base.html. Each feature lives in its own file beside this one.
//
// There are no dependencies and no build step: the browser loads these files
// as written, so an import path must be the file's real relative URL,
// extension included.
import { initCopyButtons } from './copy-buttons.js'
import { initMobileNav } from './mobile-nav.js'
import { initSearch } from './search.js'
import { initThemeSwitch } from './theme-switch.js'

initCopyButtons()
initMobileNav()
initSearch()
initThemeSwitch()
